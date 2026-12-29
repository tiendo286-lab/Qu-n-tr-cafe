// Bảng lương theo ngày (trang thử — anh Tiến chốt 10/12/2026): mỗi ngày · mỗi ca (Sáng / Chiều / Tối) · đủ 5 cơ sở · ĐỦ mọi nhân viên của ca,
// bên trái số của WEB, bên phải số của HRM, cột cuối nói lệch chỗ nào để anh sửa trên HRM. File HRM là chuẩn trả lương; web chỉ để đối chiếu.
// Hàm thuần, chạy trên trình duyệt. KHÔNG tính lại luật: giờ công lấy của máy chủ (app_bc_luong_ngay, tệp 304 — gio_tinh của app__gio_ngay),
// cộng / trừ / phạt lấy nguyên từ phieuHrm() + phieuTrangThai() (bang_cong_hrm_tinh.js), ghép ca web ↔ HRM theo đúng thứ tự của soCaHrm().
//   · Lương web  = giờ công web × lương giờ trong file HRM (luongGio). Người lương tháng (FULL TIME): không nhân được → chỉ so giờ.
//   · Trả ngoài  = số tiền đã trả cho ca (phiếu chi đã ghép / ô tiền mặt cũ) — không đem so với HRM.
//   · HRM        = "Lương theo ca" (vào – ra, giờ quy đổi, lương, các khoản phạt, phụ cấp ca) + phiếu cộng / trừ + mức HRM tự phạt quên chấm công.
// Tính là LỆCH (em tự đặt ngưỡng, anh chọn "lệch ca, lệch giờ, lệch tiền"): một bên có ca bên kia không · khác chi nhánh / khác ca · Thiếu check out / Thiếu chấm công ·
//   giờ vào / ra chênh từ 30 phút · lương chênh từ LUONG_LECH đồng · phiếu web chưa có trên HRM · HRM tự phạt mà web không phạt · ca trả ngoài mà HRM cũng có công ·
//   ca trả ngoài chưa ghi tiền. KHÔNG tính là lệch (chỉ hiện): phụ cấp ca và phạt đi muộn / về sớm của HRM (web không có luật này), phiếu anh tự lập trên HRM.
import { GIO_LECH, PS_NGAN, phuCa, psNgan } from './bang_cong_hrm_ca_tinh.js?v=2026.12.29.2';
import { HRM_CS, luongGio, maGon } from './bang_cong_hrm_tinh.js?v=2026.12.29.2';

export const GIO_TINH_LECH = 0.5;   // giờ: số giờ tính lương hai bên chênh từ ngần này thì báo (anh chọn "giờ chênh từ 30 phút")
export const PHAT_TU_CA = 200000;   // mức HRM tự phạt một ca có lịch mà không chấm công (= PHAT_HRM_CA của hrm_tuan_tinh.js)
export const LUONG_THANG_MIN = 1000000;   // đồng: HRM để "Toàn thời gian" mà mức dưới ngần này là nhập nhầm lương giờ
export const LUONG_LECH = 10000;   // đồng: lương một ca hai bên chênh từ ngần này mới báo (dưới mức này là do HRM làm tròn giờ theo lịch)
export const CS = ['LHP', 'ĐK', 'HS', 'LL', 'LLB'], CA = ['Sáng', 'Chiều', 'Tối'];
// Người anh Tiến chấm trực tiếp trên HRM (anh chốt 10/12/2026: "t sẽ chấm trực tiếp hrm nhưng vẫn để ở bảng này để xem ca" → chọn "Không báo gì", "Em ghi cố định 3 người"):
// vẫn hiện ca, giờ web và số HRM, nhưng KHÔNG báo lệch chấm công, KHÔNG báo thiếu phiếu, không đếm vào số dòng lệch. Ghi theo mã nhân viên trên web.
export const CHI_XEM = ['12', '14', 'NV01'];
// Người KHÔNG tính vào định biên Ở MỘT SỐ CƠ SỞ (anh Tiến 10/12/2026: mã 22 là kế toán, "k tính định biên ở lhp" — ở cơ sở khác vẫn tính như nhân viên):
// không đếm vào số người có mặt khi so định biên của cơ sở ghi ở đây, và ca ở cơ sở đó KHÔNG báo đỏ (anh Tiến 10/12: "kế toán sẽ k báo đỏ nữa" —
// việc kế toán chỉ chấm trên HRM, web không ghi ca nên trước cứ báo "HRM có công, web không ghi"). Vẫn hiện ca, giờ và lương HRM để xem.
export const KHONG_DB = { 22: ['LHP'] };
const khongDb = (ma, cs) => (KHONG_DB[maGon(ma)] || []).includes(cs);
// Khoá "đã duyệt lệch giờ / lương" của một ca (anh Tiến 10/12: "làm nút duyệt ngay cạnh các trường hợp này, có thể hoàn tác được") — lưu bằng app_bc_hrm_xong (tệp 296).
// Gắn cả số giờ hai bên: file HRM mới hoặc web đổi giờ làm ca đó lệch KHÁC đi thì dấu duyệt cũ hết hiệu lực, dòng đỏ lại.
export const khoaDuyet = (e, d, rid, gioHrm, gioWeb) => `bln:${Number(e) || 0}:${String(d).replace(/-/g, '')}:${Number(rid) || 0}:${Math.round((Number(gioHrm) || 0) * 100) * 10000 + Math.round((Number(gioWeb) || 0) * 100)}`;
const CS_WEB = new Map(Object.entries(HRM_CS).map(([k, v]) => [v.toLowerCase(), k]));
const phut = (s) => { const m = String(s ?? '').match(/(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const khung = (tg) => { const m = String(tg ?? '').match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/); if (!m) return null; const a = phut(m[1]); let b = phut(m[2]); if (b <= a) b += 1440; return [a, b]; };
const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN'), h2 = (n) => (Number(n) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const lau = (p) => (p >= 60 ? `${Math.floor(p / 60)} giờ${p % 60 ? ` ${p % 60} phút` : ''}` : `${p} phút`);
const tenCv = (s) => String(s || '').replace(/^[^–]*–\s*/, '');
const xep = (a, b) => String(a).localeCompare(String(b), 'vi', { numeric: true });

// W = app_bc_luong_ngay(tháng); L = docLuongHrm(file) hoặc null; D = app_bang_cong(tháng); P = phieuHrm(D, X); T = phieuTrangThai(P, L).T
// Trả { coL, coTien, ngay: { 'YYYY-MM-DD': { d, rows, lech, khac, web: { nguoi, gio, tien }, hrm: { nguoi, gio, tien } } }, tong: { ngay, khop, lech, dong } }
//   row = { e, code, name, d, cs, ca, kieu: 'lam' | 'nghi' | 'hrm' | 'khoan', nhan: [..], web: {...} | null, hrm: {...} | null, hrmVi: '' | 'tm' | 'ngoai' | 'box' | 'chung' | 'chua',
//           lech: [chữ — lệch chấm công], lechP: [chữ — phiếu HRM chưa có], ghi: [chữ], tt: 'lech' | 'phieu' | 'khop' | 'khongso' }
//   nhan có thêm 'xem' = người trong CHI_XEM (chấm trực tiếp trên HRM — chỉ xem ca)
//   row.thu = { k, chu, duyet } khi web có ca mà HRM chưa có: duyet = true (anh bấm "Thử việc, không lương") thì hết lệch, nhãn 'tv', web.luong = 0
//   row.gio = { k, chu, duyet } khi ca lệch giờ tính lương / lệch lương: duyet = true (khoá k nằm trong `duyet`) thì không còn là dòng lệch
// Khoá "ngày thử việc — không lương" của một ca web mà HRM chưa có (anh Tiến 10/12/2026: "đây là ngày thử việc k có lương") — lưu chung chỗ với khoá duyệt lệch giờ (app_bc_hrm_xong).
export const THU_TOI_DA = 2;   // anh Tiến 10/12/2026: "mỗi nhân viên chỉ được tích thử việc 2 lần"
export const khoaThu = (e, d, rid) => `blt:${Number(e) || 0}:${String(d).replace(/-/g, '')}:${Number(rid) || 0}`;
// Ca của người NGHỈ VIỆC: có đi làm, không trả lương, vẫn tính định biên (anh Tiến 10/12: "nhân viên nghỉ việc k phải thử việc" → chọn "Thêm nút riêng"). Không giới hạn số ca.
export const khoaNghiViec = (e, d, rid) => `blv:${Number(e) || 0}:${String(d).replace(/-/g, '')}:${Number(rid) || 0}`;
// Nút "Chốt" ở dòng đỏ / vàng (anh Tiến 10/12/2026: "t đã làm trên hrm nhưng chưa tải lại … để biết là đã xong"): dấu TẠM tới lần tải file HRM kế tiếp —
// khoá mang dấu giờ của file đang lưu (tepSo), tải file mới thì khoá cũ tự hết; file mới còn lệch thì dòng đỏ lại (anh chọn "Tự hết, còn lệch thì đỏ lại").
const soMa = (r) => (Number(r.e) > 0 ? Number(r.e) : 900000000 + [...String(r.code || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99999989, 7));
export const tepSo = (at) => String(at || '').replace(/\D/g, '').slice(2, 14) || '0';   // '2026-12-10 15:21:33' → '261210152133'
const viTri = (r) => (CA.indexOf(r.ca) + 1) * 100 + (CS.indexOf(r.cs) + 1) * 10 + ['lam', 'nghi', 'hrm', 'khoan'].indexOf(r.kieu) + 1;
export const khoaChot = (r, tep = '0') => `blc:${soMa(r)}:${String(r.d).replace(/-/g, '')}:${viTri(r)}:${String(tep || '').replace(/\D/g, '').slice(0, 12) || '0'}`;
// Bấm Chốt mở bảng giờ hai bên rồi chọn (anh Tiến 10/12: "chốt sẽ là có bảng giờ, chốt web hoặc chốt hrm"):
//   Chốt theo WEB = web đúng, anh đã / sẽ sửa HRM → khoá blc ở trên (tạm, tải file mới tự hết).
//   Chốt theo HRM = HRM đúng, để nguyên, KHÔNG sửa gì trên web (anh chọn "Chỉ ghi dấu") → khoá blh, giữ cả khi tải file mới; khoá mang giờ HRM + giờ web của ca nên số đổi thì phải chốt lại.
export const khoaChotHrm = (r) => `blh:${soMa(r)}:${String(r.d).replace(/-/g, '')}:${viTri(r)}:${Math.round((Number(r.hrm?.gio) || 0) * 100) * 10000 + Math.round((Number(r.web?.gio) || 0) * 100)}`;
// Nút "Đồng ý thừa" ở ca thừa người so với định biên (anh Tiến 10/12: "t bấm xác nhận là ca có thừa tức là t đồng ý") — khoá theo ngày · ca · cơ sở · số người thừa (số thừa đổi thì phải đồng ý lại).
// Ca THIẾU người cũng đồng ý được (anh Tiến 10/12: "cho ca đồng ý thiếu nữa"): cùng loại khoá, số cuối = 1000 + số người thiếu để không lẫn với khoá thừa.
export const khoaThua = (d, ca, cs, diff) => { const n = Math.round(Number(diff) || 0); return `bld:${String(d).replace(/-/g, '')}:${CA.indexOf(ca) + 1}:${CS.indexOf(cs) + 1}:${n < 0 ? 1000 - n : n}`; };
// 16/12 ô đỏ "quên giờ" của ngày (khung Máy sửa trên HRM): HRM có đúng một trong giờ vào / ra, hoặc ca web đi làm mà HRM không chấm công (HRM tự phạt cả ca / có ca không giờ)
export const quenGio = (r) => { const h = r?.hrm; if (!h || r.nhan?.includes('xem') || r.nhan?.includes('kdb')) return false;   // dòng "không so" (chỉ xem / việc kế toán): không đếm
  if (!h.khongCa && !!h.vao !== !!h.ra) return true;
  return r.kieu === 'lam' && !!r.web && (h.khongCa ? Number(h.tu) > 0 : !h.vao && !h.ra); };
export function bangLuongNgay({ W = [], L = null, D = null, P = null, T = null, thang = '', duyet = [], thuKhac = {}, tep = '0' } = {}) {   // tep = tepSo(giờ lưu file HRM)   // thuKhac = { mã số người: số ca thử việc đã tích ở THÁNG KHÁC }
  const DUYET = new Set(duyet || []);
  // lệch giờ tính lương / lệch lương của một ca: r.gio = { k, chu, duyet }; chưa duyệt thì là dòng lệch (đỏ), đã duyệt thì không tính lệch
  const lechGio = (r, w, h, gw, chu) => { const k = khoaDuyet(w.e, w.d, w.r, h.gio, gw); r.gio = { k, chu, duyet: DUYET.has(k) }; if (!r.gio.duyet) r.lech.push(chu); };
  const trong = (d) => !thang || String(d).startsWith(thang);
  const rows = [], coL = !!L?.caDu, coTien = !!L?.coTien;
  const moi = (o) => { const r = { nhan: [], web: null, hrm: null, hrmVi: '', lech: [], lechP: [], ghi: [], items: [], ...o }; rows.push(r); return r; };
  const oWeb = (w, rate) => ({ in: w.in || '', out: w.out || '', gio: Number(w.gio) || 0, luong: w.tm ? (w.cash == null ? null : Number(w.cash)) : rate ? Math.round((Number(w.gio) || 0) * rate) : null, muc: rate || null, phat: 0, cong: 0, tru: 0 });
  const oHrm = (h) => ({ cs: h.cs, ten: String(h.tenCa || '').trim(), vao: h.vao || '', ra: h.ra || '', gio: Number(h.gio) || 0, luong: h.luong ?? null, phat: Number(h.phat) || 0, pc: Number(h.pc) || 0, cong: 0, tru: 0, tu: 0, qi: Number(h.qi) || 0, qo: Number(h.qo) || 0,
    tg: h.tg || '', ps: !!h.ps, thuc: h.thuc ?? null, ...(h.ct ? { ct: h.ct } : {}) });   // qi / qo = phạt quên check-in / check-out (đã nằm trong phat) · tg = lịch ca, ps = ca phát sinh, ct = chi tiết HRM (16/12, hrm_ct.js)
  // ---- 1. gom theo người · ngày
  const nhom = new Map(), o = (g, d) => { const k = `${g}|${d}`; if (!nhom.has(k)) nhom.set(k, { g, d, hs: [], ws: [] }); return nhom.get(k); };
  const ten = new Map();   // mã gọn → { e, code, name }
  for (const r of D?.rows || []) ten.set(maGon(r.code), { e: Number(r.employee_id), code: r.code, name: r.name });
  for (const w of W) { if (!trong(w.d)) continue; ten.set(maGon(w.code), { e: Number(w.e), code: w.code, name: w.name }); o(maGon(w.code), w.d).ws.push(w); }
  const hrmCo = {}, hrmCa = {};
  for (const h of (coL ? L.ca : [])) { if (!trong(h.d)) continue;
    if (psNgan(h)) continue;   // ca phát sinh rất ngắn: bỏ như soCaHrm (theo khung giờ thật — ca anh thêm tay trên HRM không bị bỏ)
    const csW = CS_WEB.get(String(h.cs).toLowerCase()) || h.cs, phu = phuCa(h);
    if (h.vao && !khongDb(h.ma, csW)) for (const ca of phu) { const kk = `${h.d}|${ca}|${csW}`; (hrmCo[kk] ||= new Set()).add(maGon(h.ma)); }
    if (h.vao && !khongDb(h.ma, csW)) for (const ca of phu) (hrmCa[`${h.d}|${ca}|${csW}|${maGon(h.ma)}`] ||= h);   // để kê người ca dài (vd Full time tối 15:00–23:00) ở ca bị chồng giờ   // người HRM có chấm công vào ở ca này (ca dài phủ ca nào tính ca đó — như định biên)
    o(h.ma, h.d).hs.push({ ...h, csGoc: h.cs, cs: csW, phu, da: new Set(), ws: [] }); }
  const coBox = W.some((w) => w.cs === 'LLB');
  const nghi = new Map();   // người nghỉ theo (mã|ngày): dòng covers có người nghỉ, còn tính nghỉ
  for (const c of D?.covers || []) { if (!c.absent_id || c.nghi_tinh === false || !trong(c.date)) continue; const g = maGon(String(c.absent || '').split(' – ')[0]); if (!g) continue;
    const k = `${g}|${c.date}`; (nghi.get(k) || nghi.set(k, []).get(k)).push(c); if (!nhom.has(k)) o(g, c.date);
    if (!ten.has(g)) ten.set(g, { e: Number(c.absent_id), code: String(c.absent).split(' – ')[0], name: tenCv(c.absent) }); }
  // ---- 2. ghép ca web ↔ HRM (thứ tự như soCaHrm): đúng chi nhánh + ca → khác chi nhánh → khác ca
  for (const { g, d, hs, ws } of nhom.values()) {
    const p = ten.get(g) || { e: null, code: hs[0]?.maGoc || g, name: hs[0]?.ten || '' }, trongHrm = !!L?.nv?.[g];
    const dongW = (w, x = {}) => { const rate = w.tm ? null : luongGio(L, w.code, w.d);
      const r = moi({ e: Number(w.e), code: w.code, ...(w.maWeb ? { maWeb: w.maWeb } : {}), name: w.name, d, cs: w.cs, ca: w.ca, kieu: 'lam', r: w.r ?? null, web: oWeb(w, rate), ft: !!w.ft, ...x });
      if (w.tm) { r.nhan.push('tm'); if (!r.web.luong) r.lech.push('Ca trả ngoài chưa ghi tiền đã trả'); if (w.cash_hong) r.lech.push('Phiếu chi đã ghép cho ca này không còn khớp — ghép lại ở Trả lương tiền mặt'); }
      else if (w.ft || (coL && trongHrm && !rate)) r.nhan.push('ft');
      return r; };
    if (!coL) { for (const w of ws) dongW(w, { hrmVi: w.tm ? 'tm' : 'chua' }); }
    else if (!trongHrm) { for (const w of ws) { const r = dongW(w, { hrmVi: w.tm ? 'tm' : 'ngoai' });
        if (!w.tm) { const kv = khoaNghiViec(w.e, w.d, w.r); r.nv = { k: kv, chu: '', duyet: DUYET.has(kv) }; } }   // người không có trong file HRM (vd đã nghỉ việc): vẫn có nút "Nghỉ việc, không lương" để tính định biên
      for (const h of hs) { if (h.cs === 'LLB' && !coBox) { moi({ ...p, d, cs: h.cs, ca: h.phu[0] || 'Sáng', kieu: 'hrm', hrm: oHrm(h), hrmVi: 'box' }); continue; }
        moi({ ...p, d, cs: h.cs, ca: h.phu[0] || 'Sáng', kieu: 'hrm', hrm: oHrm(h), lech: [ten.has(g) ? 'HRM có công, web không ghi đi làm' : 'Mã này chỉ có trên HRM, web không có người này'], bu: ten.has(g) }); } }
    else {
      let con = ws.filter((w) => !w.tm); const cap = [];   // cap = [w, h, kiểu]
      const ghep = (dk, kieu) => { con = con.filter((w) => { const h = hs.find((x) => dk(x, w)); if (!h) return true; h.da.add(kieu === 'khac_ca' ? '*' : w.ca); h.ws.push(w); cap.push([w, h, kieu]); return false; }); };
      ghep((h, w) => h.cs === w.cs && h.phu.includes(w.ca) && !h.da.has(w.ca), 'dung');
      ghep((h, w) => !h.da.size && h.phu.includes(w.ca), 'khac_cs');
      ghep((h, w) => !h.da.size && h.cs === w.cs, 'khac_ca');
      // một dòng HRM FULL TIME phủ hai ca web: tiền HRM hiện ở ca CHÍNH = ca web nhiều giờ nhất (bằng giờ → ca sớm hơn), ca kia ghi "chung" (anh Tiến 29/12/2026)
      const chinh = new Map(); for (const h of hs) if (h.ws.length) chinh.set(h, [...h.ws].sort((a, b) => (Number(b.gio) || 0) - (Number(a.gio) || 0) || CA.indexOf(a.ca) - CA.indexOf(b.ca))[0]);
      for (const [w, h, kieu] of cap.sort((a, b) => CA.indexOf(a[0].ca) - CA.indexOf(b[0].ca))) {
        if (chinh.get(h) !== w) { dongW(w, { hrmVi: 'chung', chung: chinh.get(h).ca }).ghi.push(`HRM chung một dòng với ca ${chinh.get(h).ca} (ca FULL TIME) — số HRM ở dòng ca ${chinh.get(h).ca}`); continue; }
        const r = dongW(w, { hrm: oHrm(h) }), m = h.ws.filter((x) => x.in && x.out).sort((a, b) => phut(a.in) - phut(b.in));
        if (kieu === 'khac_cs') r.lech.push(h.vao && h.ra ? `HRM chấm công ở ${h.cs}, web ghi ${w.cs} — xem lại web hay HRM ghi sai quán` : `HRM đang để ca này ở ${h.cs} — sửa chi nhánh trên HRM thành ${w.cs}`);
        if (kieu === 'khac_ca') r.lech.push(`HRM ghi "${r.hrm.ten}", web ghi ca ${w.ca} — sửa ca trên HRM`);
        if (h.vao && !h.ra) { r.lech.push(`Thiếu check out → HRM đang tính 0 giờ${r.web.luong ? `, mất ${vnd(h.ws.reduce((a, x) => a + (Number(x.gio) || 0), 0) * (r.web.muc || 0))}đ` : ''} — bổ sung giờ ra trên HRM`); continue; }
        if (!h.vao && !h.ra) { r.lech.push('Thiếu chấm công — bổ sung chấm công trên HRM'); continue; }
        const gw = h.ws.reduce((a, x) => a + (Number(x.gio) || 0), 0), dg = gw - (Number(h.gio) || 0);
        const lw = h.ws.every((x) => luongGio(L, x.code, x.d)) ? h.ws.reduce((a, x) => a + Math.round((Number(x.gio) || 0) * luongGio(L, x.code, x.d)), 0) : null;
        const dl = coTien && lw != null && r.hrm.luong != null ? lw - r.hrm.luong : null, nhieu = h.ws.length > 1 ? ` (${h.ws.length} ca)` : '';
        let noi = '';
        if (m.length) { const wi = phut(m[0].in), wo = Math.max(...m.map((x) => (phut(x.out) < phut(x.in) ? phut(x.out) + 1440 : phut(x.out)))), hv = phut(h.vao), hr = phut(h.ra) < hv ? phut(h.ra) + 1440 : phut(h.ra), dv = hv - wi, dr = hr - wo;
          noi = [dv >= GIO_LECH ? `vào muộn hơn ${lau(dv)}` : dv <= -GIO_LECH ? `vào sớm hơn ${lau(-dv)}` : '', dr <= -GIO_LECH ? `ra sớm hơn ${lau(-dr)}` : dr >= GIO_LECH ? `ra muộn hơn ${lau(dr)}` : ''].filter(Boolean).join(' · '); }
        if (r.nhan.includes('ft') || h.ft) { if (!r.nhan.includes('ft')) r.nhan.push('ft');
          const mh = Number(h.muc) || 0;   // HRM để "Toàn thời gian" mà mức như lương giờ (dưới 1 triệu) → HRM trả gần 0đ: báo đỏ, vẫn không so tiền (anh Tiến 29/12/2026: "Chỉ báo đỏ, không so tiền")
          if (!h.ft && h.ws.some((x) => x.ft) && mh > 0) r.lech.push(`HRM để loại "Bán thời gian" (lương giờ ${vnd(mh)}đ) nhưng web xếp ca FULL TIME — người làm ca FULL TIME phải là lương tháng: sửa trên HRM thành Toàn thời gian rồi Tính lại lương`);   // anh Tiến 29/12/2026 (mã 018 tháng 11)
          else if (h.ft && mh > 0 && mh < LUONG_THANG_MIN) r.lech.push(`HRM để loại "Toàn thời gian" (lương tháng) nhưng mức ${vnd(mh)}đ — giống lương giờ, HRM chỉ tính ${vnd(r.hrm.luong)}đ cho ca này — sửa trên HRM thành Bán thời gian, lương giờ ${vnd(mh)}đ rồi Tính lại lương`);
          else if (h.ft && mh >= LUONG_THANG_MIN && Math.abs(dg) >= GIO_TINH_LECH)   // lương tháng: so GIỜ như lương giờ, không so tiền (anh Tiến 29/12/2026: "Chỉ so giờ, không so tiền")
            lechGio(r, w, h, gw, `Giờ tính lương lệch ${h2(Math.abs(dg))} giờ: web ${h2(gw)}${nhieu} · HRM ${h2(h.gio)}${noi ? ` (HRM ${noi})` : ''} — lương tháng, HRM trả theo giờ HRM`);
          else r.ghi.push(h.ft && mh >= LUONG_THANG_MIN ? 'Lương tháng — so giờ, không so tiền' : 'Lương tháng — chỉ đối chiếu có ca, không so giờ / tiền'); }
        else if (Math.abs(dg) >= GIO_TINH_LECH) lechGio(r, w, h, gw, `Giờ tính lương lệch ${h2(Math.abs(dg))} giờ: web ${h2(gw)}${nhieu} · HRM ${h2(h.gio)}${noi ? ` (HRM ${noi})` : ''}${dl != null && Math.abs(dl) >= 1000 ? ` → lương ${dl > 0 ? 'HRM ít hơn' : 'HRM nhiều hơn'} ${vnd(Math.abs(dl))}đ` : ''}`);
        else if (dl != null && Math.abs(dl) >= LUONG_LECH) lechGio(r, w, h, gw, `Lương lệch ${vnd(Math.abs(dl))}đ: web ${vnd(lw)}đ${nhieu} · HRM ${vnd(r.hrm.luong)}đ`);
        else if (noi) r.ghi.push(`HRM bấm ${noi} (giờ tính lương không đổi)`);
      }
      for (const w of con) { const chu = 'HRM chưa có ca này — thêm ca / bổ sung chấm công trên HRM', k = khoaThu(w.e, w.d, w.r), r = dongW(w, { lech: [chu] });
        r.thu = { k, chu, duyet: DUYET.has(k) }; const kv = khoaNghiViec(w.e, w.d, w.r); r.nv = { k: kv, chu, duyet: DUYET.has(kv) }; }   // có nút "Thử việc, không lương" (hoàn tác được)
      for (const w of ws.filter((x) => x.tm)) { const h = hs.find((x) => !x.da.size && x.phu.includes(w.ca));
        if (!h) { dongW(w, { hrmVi: 'tm' }); continue; } h.da.add(w.ca); dongW(w, { hrm: oHrm(h), lech: [`Ca trả ngoài mà HRM cũng có công (${h.cs} · ${String(h.tenCa).trim()}) — dễ trả hai lần`] }); }
      for (const h of hs) { if (h.da.size) continue;
        if (h.cs === 'LLB' && !coBox) { moi({ ...p, d, cs: h.cs, ca: h.phu[0] || 'Sáng', kieu: 'hrm', hrm: oHrm(h), hrmVi: 'box' }); continue; }
        h.thua = moi({ ...p, d, cs: h.cs, ca: h.phu[0] || 'Sáng', kieu: 'hrm', hrm: oHrm(h), lech: ['HRM có công, web không ghi đi làm — kiểm tra'], h, bu: true }); }
    }
    // ---- 3. người nghỉ: một dòng ở đúng ca nghỉ (nếu HRM lại có công ca đó thì gộp vào dòng nghỉ)
    const daNghi = new Set();
    for (const c of nghi.get(`${g}|${d}`) || []) { const k = `${c.report_id}`; if (daNghi.has(k)) continue; daNghi.add(k);
      if (rows.some((r) => r.kieu === 'lam' && r.e === Number(c.absent_id) && r.d === d && r.r != null && Number(r.r) === Number(c.report_id))) continue;   // vẫn có tên đi làm ca đó
      const thua = rows.find((r) => r.kieu === 'hrm' && r.h && r.e === Number(c.absent_id) && r.d === d && r.cs === c.branch && r.h.phu.includes(c.shift));
      const r = thua || moi({ ...p, e: Number(c.absent_id), d, cs: c.branch, ca: c.shift });
      // ly / nghiDuyet / nghiPhat: phần 4 đối soát HRM (17/12) — máy gỡ lịch HRM ca nghỉ đã duyệt mà web không phạt (hrm_tuan_tinh.js)
      Object.assign(r, { kieu: 'nghi', web: { in: '', out: '', gio: 0, luong: null, muc: null, phat: 0, cong: 0, tru: 0 }, cover: c.id, ly: c.reason || '', nghiDuyet: !!c.approved, nghiPhat: Number(c.fine) || 0 }); r.nhan.push('nghi');
      if (thua) r.lech = ['Web ghi nghỉ mà HRM vẫn có công ca này — kiểm tra'];
      r.ghi.push([`Nghỉ: ${c.reason_label || c.reason || ''}`, c.helper ? `${tenCv(c.helper)} làm thay${c.x2 && c.thay_tinh !== false ? ' (x2)' : ''}` : 'không có người thay', c.approved ? '' : 'CHƯA DUYỆT'].filter(Boolean).join(' · '));
      if (!c.approved) r.lech.push('Dòng nghỉ này chưa duyệt (Duyệt theo buổi) — chưa tính trừ / phạt'); }
    // người làm thay / làm thêm: ghi rõ làm hộ ai
    for (const c of D?.covers || []) { if (c.date !== d || !c.helper_id || c.thay_tinh === false) continue;
      const r = rows.find((x) => x.kieu === 'lam' && x.d === d && x.e === Number(c.helper_id) && Number(x.r) === Number(c.report_id) && maGon(x.code) === g); if (!r) continue;
      if (c.absent) { if (!r.nhan.includes('ho')) r.nhan.push('ho'); r.ghi.push(`Làm hộ ${tenCv(c.absent)}${c.reason_label ? ` (${c.reason_label})` : ''}`); } else r.ghi.push(`Làm thêm${c.reason_label ? ` (${c.reason_label})` : ''}`); }
  }
  // ---- 4. phiếu cộng / trừ / phạt của web (đúng luật phieuHrm) gắn vào dòng của ca đó
  const dongCua = (e, d, cs, ca) => rows.find((r) => r.e === e && r.d === d && r.cs === cs && r.ca === ca && r.kieu !== 'hrm')
    || rows.filter((r) => r.e === e && r.d === d && r.cs === cs).sort((a, b) => CA.indexOf(a.ca) - CA.indexOf(b.ca))[0] || null;
  const tuK = new Set();   // phiếu phạt web mà HRM đã tự phạt quên chấm công → không đưa vào file phiếu (khỏi phạt hai lần)
  const PQ = L?.phatQuen || null, tuPhat = (code, d, cs) => (PQ ? PQ[`${maGon(code)}|${d}|${String(HRM_CS[cs] || cs).toLowerCase()}`] || 0 : 0);
  // Chia tiền HRM tự phạt về ĐÚNG CA (anh Tiến 29/12/2026: "1 ngày nhưng 2 ca khác nhau sao lại gộp chung"): file HRM chỉ cho tổng phạt của người · ngày · quán;
  // khi tổng đó đúng bằng PHAT_TU_CA × số ca "có lịch mà không chấm công" (ca web ghi nghỉ / ca đi làm HRM không có giờ vào lẫn ra) và có từ 2 ca → mỗi ca mang PHAT_TU_CA
  // (r.hrm.tuCa = true). Không tròn / không rõ ca → để một dòng như cũ, ghi rõ "phạt cả ngày".
  const khongCham = (r) => !(r.hrm && !r.hrm.khongCa && (r.hrm.vao || r.hrm.ra)) && !['chung', 'tm', 'ngoai', 'box', 'chua'].includes(r.hrmVi) && !r.nhan.includes('tm');
  const caPhat = (g, d, cs) => (cs ? rows.filter((r) => maGon(r.code) === g && r.d === d && r.cs === cs && (r.kieu === 'nghi' || (r.kieu === 'lam' && !r.thu?.duyet && !r.nv?.duyet)) && khongCham(r)) : []);
  const chiaTu = new Map();   // khoá quỹ phạt → các dòng ca chia đều
  if (PQ) for (const [k, t] of Object.entries(PQ)) { const [g, d, csTen] = k.split('|'); if (!trong(d) || !(t > 0)) continue;
    const ds = caPhat(g, d, CS_WEB.get(csTen) || ''); if (ds.length >= 2 && t === ds.length * PHAT_TU_CA) chiaTu.set(k, ds); }
  const tuDong = (r, code, d, cs) => { const ds = chiaTu.get(`${maGon(code)}|${d}|${String(HRM_CS[cs] || cs).toLowerCase()}`); return ds?.includes(r) ? PHAT_TU_CA : tuPhat(code, d, cs); };
  for (const ng of [...(P?.hrm || []), ...(P?.tm || [])]) for (const i of ng.items) { if (!trong(i.date)) continue;
    const e = Number(ng.employee_id), s = T?.get(i.k) || null, tien = s?.tien ?? i.tien ?? null, laCong = ['x2', 'tc', 'tay_c'].includes(i.loai), cot = laCong ? 'cong' : i.loai === 'phat' ? 'phat' : 'tru';
    let r = dongCua(e, i.date, i.branch, i.shift);
    if (!r) r = moi({ e, code: ng.code, name: ng.name, d: i.date, cs: i.branch, ca: '', kieu: 'khoan', web: { in: '', out: '', gio: 0, luong: null, muc: null, phat: 0, cong: 0, tru: 0 } });
    if (!r.web) r.web = { in: '', out: '', gio: 0, luong: null, muc: null, phat: 0, cong: 0, tru: 0 };
    if (i.loai === 'x2' && !r.nhan.includes('x2')) r.nhan.push('x2'); if (i.loai === 'tc' && !r.nhan.includes('tc')) r.nhan.push('tc');
    const tay = i.loai === 'tay_c' || i.loai === 'tay_t';   // phiếu nhập tay của web: hiện thành dòng riêng có nút Sửa / Xoá (anh Tiến 10/12), không ghi lặp vào ô ghi chú
    r.web[cot] += tien || 0; if (!tay) r.ghi.push(String(i.text || '').replace(/ · .*$/, '') + (tien && !/\dđ/.test(i.text || '') ? ` = ${vnd(tien)}đ` : ''));
    r.items.push({ k: i.k, loai: i.loai, cot, tien, trang: s?.trang || (ng.tienMat || i.tm ? 'tm' : 'chua'), ...(tay ? { tay: true, lyDo: i.lyDo || '', sub: i.sub || '' } : {}) });
    if (ng.tienMat || i.tm) continue;   // người / ca trả ngoài: không lập phiếu trên HRM
    if (!coL) continue;
    const tu = i.loai === 'phat' ? tuDong(r, ng.code, i.date, i.branch) : 0;
    if (tu > 0) { r.tuKhop = true; tuK.add(i.k); if (s?.trang === 'co') r.lech.push(`HRM phạt hai lần: tự phạt ${vnd(tu)}đ và có cả phiếu phạt ${vnd(tien)}đ`); else if (tu !== tien) r.lech.push(`Phạt lệch: web ${vnd(tien)}đ · HRM tự phạt ${vnd(tu)}đ`); continue; }
    if (s?.trang === 'co') continue;
    (r.lechPK ||= []).push(i.k);   // khoá phiếu cùng thứ tự lechP — ô "đồng ý lập" (dyK)
    r.lechP.push(s?.trang === 'thieu' ? `Chưa tính được ${laCong ? 'phiếu cộng' : 'phiếu trừ'} (${s.vi})` : `HRM chưa có phiếu ${laCong ? 'cộng' : cot === 'phat' ? 'phạt' : 'trừ'} ${vnd(tien)}đ (${i.loai === 'x2' ? 'x2' : i.loai === 'tc' ? 'thông ca' : i.loai === 'phat' ? 'bỏ ca' : i.loai === 'am' ? 'âm tiền' : i.loai === 'tru' ? 'nghỉ nhờ QL tìm' : 'nhập tay'})`);
  }
  // ---- 5. phiếu cộng / trừ đang có trên HRM + mức HRM tự phạt quên chấm công: gắn vào dòng đầu của người đó · ngày · chi nhánh
  const dongHrm = (g, d, cs) => { const ds = rows.filter((r) => maGon(r.code) === g && r.d === d && (!cs || r.cs === cs)).sort((a, b) => CA.indexOf(a.ca) - CA.indexOf(b.ca)); return ds.find((r) => r.hrm) || ds[0] || null; };
  const hrmTrong = () => ({ cs: '', ten: '', vao: '', ra: '', gio: 0, luong: null, phat: 0, pc: 0, cong: 0, tru: 0, tu: 0, qi: 0, qo: 0, khongCa: true });
  for (const x of (coL ? L.phieu || [] : [])) { if (!trong(x.ngay)) continue; const cs = CS_WEB.get(String(x.cs).toLowerCase()) || '', p = ten.get(x.ma);
    let r = dongHrm(x.ma, x.ngay, cs) || dongHrm(x.ma, x.ngay, '');
    if (!r) r = moi({ e: p?.e ?? null, code: p?.code || x.maGoc, name: p?.name || x.nv || '', d: x.ngay, cs: cs || 'LHP', ca: '', kieu: 'khoan' });
    if (!r.hrm) { r.vi0 = r.hrmVi; r.hrm = hrmTrong(); if (r.hrmVi !== 'tm' && r.hrmVi !== 'ngoai') r.hrmVi = ''; }
    r.hrm[x.tru ? 'tru' : 'cong'] += x.tien; (r.hrm.phieu ||= []).push(`${x.tru ? 'Phiếu trừ' : 'Phiếu cộng'} ${vnd(x.tien)}đ${x.ten ? ` "${x.ten}"` : ''}${x.ghi ? ` — ${x.ghi}` : ''}`);
    (r.hrm.phieuDs ||= []).push({ tru: !!x.tru, tien: x.tien, ten: x.ten || '', ghi: x.ghi || '', khop: '', i: r.hrm.phieuDs.length }); }   // i: thứ tự phiếu ở dòng gốc — khoá "Phiếu đúng — giữ" (khoaPhieuGiu) không đổi khi phiếu khác dời đi
  // mỗi phiếu HRM một dòng riêng trong bảng ca (anh Tiến 10/12: "tách riêng từng phiếu để t đọc được"): ghi khớp với khoản nào của web (cùng người · ngày · cơ sở, khoản HRM đã có phiếu)
  // Phiếu HRM khớp khoản web của ca nào thì DỜI về dòng ca đó (anh Tiến 29/12/2026: mọi khoản tiền hiện đúng ca, không dồn một dòng của ngày) — HRM ghi phiếu theo ngày, không ghi ca;
  // phiếu không khớp khoản nào / khớp các khoản ở nhiều ca / ca kia đang ghép chung một dòng HRM dài thì ở lại dòng đầu.
  { const TEN = { x2: 'cộng x2', tc: 'phụ cấp thông ca', tay_c: 'phiếu cộng nhập tay', tru: 'trừ lương', phat: 'phạt bỏ ca', am: 'trừ âm tiền', tay_t: 'phiếu trừ nhập tay' };
    const doi = [], dongItem = (i) => rows.find((x) => x.items.includes(i));
    for (const r of rows) { if (!r.hrm?.phieuDs) continue; const g = maGon(r.code);
      const kho = rows.filter((x) => maGon(x.code) === g && x.d === r.d && x.cs === r.cs).flatMap((x) => x.items).filter((i) => i.trang === 'co' && !i.dung);
      for (const p of r.hrm.phieuDs) { const cung = kho.filter((i) => (i.cot === 'cong') === !p.tru && !i.dung), mot = cung.find((i) => Number(i.tien) === p.tien);
        if (mot) { mot.dung = true; p.khop = `khớp ${TEN[mot.loai] || 'khoản'} của web`; doi.push([r, p, [dongItem(mot)]]); continue; }
        if (cung.length > 1 && cung.reduce((a, i) => a + (Number(i.tien) || 0), 0) === p.tien) { cung.forEach((i) => { i.dung = true; }); p.khop = `khớp tổng ${cung.length} khoản của web (${[...new Set(cung.map((i) => TEN[i.loai] || 'khoản'))].join(', ')})`;
          doi.push([r, p, [...new Set(cung.map(dongItem))]]); } } }
    for (const r of rows) for (const i of r.items) delete i.dung;
    for (const [r, p, den] of doi) { const x = den[0]; if (den.length !== 1 || !x || x === r || ['chung', 'box', 'chua'].includes(x.hrmVi)) continue;
      const j = r.hrm.phieuDs.indexOf(p), cot = p.tru ? 'tru' : 'cong', chu = r.hrm.phieu[j];
      r.hrm.phieuDs.splice(j, 1); r.hrm.phieu.splice(j, 1); r.hrm[cot] -= p.tien;
      if (r.hrm.khongCa && !r.hrm.phieuDs.length) { r.hrm = null; r.hrmVi = r.vi0 ?? r.hrmVi; }   // dòng chỉ mang phiếu, nay hết phiếu → trả về như chưa có gì của HRM
      if (!x.hrm) { x.vi0 = x.hrmVi; x.hrm = hrmTrong(); if (x.hrmVi !== 'tm' && x.hrmVi !== 'ngoai') x.hrmVi = ''; }
      x.hrm[cot] += p.tien; (x.hrm.phieu ||= []).push(chu); (x.hrm.phieuDs ||= []).push(p); } }
  if (PQ) for (const [k, t] of Object.entries(PQ)) { const [g, d, csTen] = k.split('|'); if (!trong(d) || !(t > 0)) continue; const cs = CS_WEB.get(csTen) || '', p = ten.get(g);
    const chia = chiaTu.get(k);
    if (chia) { for (const r of chia) { if (!r.hrm) { r.hrm = hrmTrong(); r.hrmVi = ''; }
        r.hrm.tu += PHAT_TU_CA; r.hrm.phat += PHAT_TU_CA; r.hrm.tuCa = true; r.ghi.push(`HRM tự phạt ${vnd(t)}đ cả ngày ở ${r.cs} = ${chia.length} ca × ${vnd(PHAT_TU_CA)}đ — ca này ${vnd(PHAT_TU_CA)}đ`);
        if (!r.tuKhop) r.lech.push(r.kieu === 'lam' ? `HRM đang tự phạt ${vnd(PHAT_TU_CA)}đ (Thiếu chấm công) — bổ sung chấm công thì hết phạt` : `HRM tự phạt ${vnd(PHAT_TU_CA)}đ (Thiếu chấm công) mà web không phạt — xoá ca / xoá phạt trên HRM, hoặc ghi phạt trên web`); }
      continue; }
    let r = rows.find((x) => maGon(x.code) === g && x.d === d && x.cs === cs && x.kieu === 'nghi') || dongHrm(g, d, cs);
    if (!r) { if (!p) continue; r = moi({ ...p, d, cs: cs || 'LHP', ca: '', kieu: 'khoan' }); }
    if (!r.hrm) { r.hrm = hrmTrong(); r.hrmVi = ''; }
    r.hrm.tu += t; r.hrm.phat += t;
    if (caPhat(g, d, cs).length >= 2) r.ghi.push(`HRM tự phạt ${vnd(t)}đ cho cả ngày ở ${r.cs}, không chia được theo ca (không tròn ${vnd(PHAT_TU_CA)}đ một ca)`);
    if (!r.tuKhop) r.lech.push(r.kieu === 'lam' && r.hrm.khongCa !== true && r.hrm.vao ? `HRM đang phạt ${vnd(t)}đ (Thiếu chấm công) ở một ca khác trong ngày — kiểm tra lịch HRM` : r.kieu === 'lam' ? `HRM đang tự phạt ${vnd(t)}đ (Thiếu chấm công) — bổ sung chấm công thì hết phạt` : `HRM tự phạt ${vnd(t)}đ (Thiếu chấm công) mà web không phạt — xoá ca / xoá phạt trên HRM, hoặc ghi phạt trên web`); }
  // mỗi người tối đa THU_TOI_DA ca thử việc: đếm ca đang tích trong tháng (còn hiệu lực) + tháng khác; đủ rồi thì các ca còn lại không còn nút
  const demThu = {}; for (const r of rows) if (r.thu?.duyet && !CHI_XEM.includes(String(r.code || '').trim().toUpperCase())) demThu[r.e] = (demThu[r.e] || 0) + 1;
  for (const r of rows) if (r.thu) { r.thu.da = (demThu[r.e] || 0) + (Number(thuKhac?.[r.e]) || 0); r.thu.het = !r.thu.duyet && r.thu.da >= THU_TOI_DA; }
  // ---- 6. trạng thái từng dòng + gom theo ngày
  const ngay = {};
  for (const r of rows) { delete r.h; delete r.vi0;
    // lech = lệch chấm công (ca / giờ / lương / HRM tự phạt) · lechP = phiếu cộng / trừ / phạt web tính mà HRM chưa có (anh lập sau cùng)
    const kToan = r.kieu !== 'khoan' && khongDb(r.code, r.cs);
    if (kToan) { r.nhan.push('kdb'); r.lech = []; delete r.gio; delete r.thu; delete r.nv; r.ghi.unshift('Việc kế toán — chấm trên HRM, không so với web'); }
    const chiXem = CHI_XEM.includes(String(r.code || '').trim().toUpperCase());
    if (chiXem) { r.lech = []; r.lechP = []; delete r.gio; delete r.thu; delete r.nv; r.nhan.push('xem'); r.ghi.unshift('Chấm trực tiếp trên HRM — chỉ xem ca, không báo lệch'); }
    // ngày thử việc (anh đã bấm): bỏ dòng "HRM chưa có ca", lương web của ca về 0 (số gốc ở web.luongGoc) — phần thiếu phiếu của ca giữ nguyên
    if (r.thu?.duyet) { r.lech = r.lech.filter((t) => t !== r.thu.chu); r.nhan.push('tv'); r.ghi.unshift('Ngày thử việc — không lương, không cần có trên HRM'); r.web.luongGoc = r.web.luong; r.web.luong = 0; }
    if (r.nv?.duyet && !r.thu?.duyet) { r.lech = r.lech.filter((t) => t !== r.nv.chu); r.nhan.push('nv'); r.ghi.unshift('Nghỉ việc — có đi làm, không lương, không cần có trên HRM'); r.web.luongGoc = r.web.luong; r.web.luong = 0; }
    if (r.nv && r.thu?.duyet) r.nv.duyet = false;   // đã tích thử việc thì thôi nghỉ việc (chỉ một trong hai)
    const khongSo = chiXem || kToan || !!r.thu?.duyet || !!r.nv?.duyet || ['tm', 'ngoai', 'box', 'chua'].includes(r.hrmVi);
    r.tt = r.lech.length ? 'lech' : r.lechP.length ? 'phieu' : khongSo || (r.kieu === 'khoan' && !r.items.some((i) => i.trang === 'co')) ? 'khongso' : 'khop';
    // đã bấm Chốt (đã sửa trên HRM, chờ tải file): không còn tính là dòng lệch / thiếu phiếu; chữ lệch giữ ở lechC / lechPC để xem
    if (coL && (r.tt === 'lech' || r.tt === 'phieu')) { const k = khoaChot(r, tep), kh = khoaChotHrm(r), theo = DUYET.has(kh) ? 'hrm' : DUYET.has(k) ? 'web' : ''; r.chot = { k, kh, theo, duyet: !!theo, kd: theo === 'hrm' ? kh : k };   // theo = 'web' | 'hrm' | '' · kd = khoá đang có hiệu lực (để Hoàn tác)
      if (r.chot.duyet) { r.lechC = r.lech; r.lechPC = r.lechP; r.lech = []; r.lechP = []; r.lechPK = []; r.tt = 'chot'; } }
    // ca trả tiền mặt không có dòng HRM (anh Tiến 10/12: "nên hiện cả trả lương ngoài ở cột này"): phía HRM hiện giờ web + tiền mặt đã trả, cộng vào tổng phía HRM
    if (r.kieu === 'lam' && r.nhan.includes('tm') && !r.hrm && r.web) r.tienMat = { vao: r.web.in || '', ra: r.web.out || '', gio: Number(r.web.gio) || 0, luong: r.web.luong ?? null };
    const n = (ngay[r.d] ||= { d: r.d, rows: [], lech: 0, phieu: 0, duyet: 0, thu: 0, nv: 0, chot: 0, chotH: 0, web: { nguoi: new Set(), gio: 0, tien: 0 }, hrm: { nguoi: new Set(), gio: 0, tien: 0, tm: 0 } });
    n.rows.push(r); if (r.lech.length) n.lech += 1; if (r.lechP.length) n.phieu += 1; if (r.gio?.duyet) n.duyet += 1; if (r.thu?.duyet) n.thu += 1; if (r.nv?.duyet) n.nv += 1; if (r.chot?.duyet) n.chot += 1; if (r.chot?.theo === 'hrm') n.chotH += 1;
    if (r.kieu === 'lam') { n.web.nguoi.add(r.e); n.web.gio += r.web.gio; n.web.tien += (r.web.luong || 0); }
    if (r.web) n.web.tien += r.web.cong - r.web.tru - r.web.phat;
    if (r.hrm) { if (r.hrm.vao || r.hrm.gio) n.hrm.nguoi.add(maGon(r.code)); n.hrm.gio += r.hrm.gio; n.hrm.tien += (r.hrm.luong || 0) + r.hrm.pc + r.hrm.cong - r.hrm.tru - r.hrm.phat; }
    if (r.tienMat) { n.hrm.gio += r.tienMat.gio; n.hrm.tien += r.tienMat.luong || 0; n.hrm.tm += r.tienMat.luong || 0; } }
  for (const n of Object.values(ngay)) { n.web.nguoi = n.web.nguoi.size; n.hrm.nguoi = n.hrm.nguoi.size;
    n.rows.sort((a, b) => CA.indexOf(a.ca) - CA.indexOf(b.ca) || CS.indexOf(a.cs) - CS.indexOf(b.cs) || (a.kieu === 'hrm') - (b.kieu === 'hrm') || xep(a.code, b.code)); }
  const ds = Object.values(ngay);
  // số người có mặt theo HRM / số người trả ngoài (không qua HRM) của từng ca × cơ sở — để so với định biên (anh Tiến 10/12: "người đi làm lấy dữ liệu theo hrm")
  const tmCo = {}; for (const r of rows) if (r.kieu === 'lam' && r.nhan.includes('tm') && !r.hrm && !khongDb(r.code, r.cs)) { const kk = `${r.d}|${r.ca}|${r.cs}`; tmCo[kk] = (tmCo[kk] || 0) + 1; }
  // ca anh đã tích "Thử việc, không lương": người đó có đi làm (web ghi) dù HRM không có ca → vẫn tính có mặt khi so định biên (anh Tiến 10/12: "vẫn phải tính đủ định biên chứ")
  const tvCo = {}; for (const r of rows) if (r.kieu === 'lam' && r.thu?.duyet && !r.nhan.includes('tm') && !khongDb(r.code, r.cs)) { const kk = `${r.d}|${r.ca}|${r.cs}`; tvCo[kk] = (tvCo[kk] || 0) + 1; }
  const nvCo = {}; for (const r of rows) if (r.kieu === 'lam' && r.nv?.duyet && !r.nhan.includes('tm') && !khongDb(r.code, r.cs)) { const kk = `${r.d}|${r.ca}|${r.cs}`; nvCo[kk] = (nvCo[kk] || 0) + 1; }   // ca nghỉ việc đã tích: vẫn tính có mặt khi so định biên
  // ca đã Chốt mà file HRM đang lưu chưa có người đó chấm công ở ca này (HRM chưa có ca / chưa chấm công — anh nói đã bổ sung): tạm tính là có mặt tới khi tải file mới
  const chCo = {}; for (const r of rows) if (r.kieu === 'lam' && r.chot?.theo === 'web' && !r.nhan.includes('tm') && !khongDb(r.code, r.cs)) { const kk = `${r.d}|${r.ca}|${r.cs}`; if (!hrmCo[kk]?.has(maGon(r.code))) chCo[kk] = (chCo[kk] || 0) + 1; }
  // người HRM đếm vào ca × cơ sở này (ca dài chồng giờ) mà dòng của họ đang nằm ở ca khác — kê một dòng nhỏ ở ca này để anh biết ai (anh Tiến 10/12: "làm luôn dòng mã 145 trong ca chiều")
  const coDong = new Set(rows.filter((r) => r.kieu !== 'nghi').map((r) => `${r.d}|${r.ca}|${r.cs}|${maGon(r.code)}`)), caDai = {};
  for (const [kk, set] of Object.entries(hrmCo)) for (const g of set) { if (coDong.has(`${kk}|${g}`)) continue; const h = hrmCa[`${kk}|${g}`]; if (!h) continue;
    const [d, , cs] = kk.split('|'), noi = rows.find((r) => r.d === d && r.cs === cs && maGon(r.code) === g && r.kieu !== 'nghi' && (r.hrm ? r.hrm.vao === (h.vao || '') : true)), p = ten.get(g);
    (caDai[kk] ||= []).push({ ma: p?.code || h.maGoc || h.ma, ten: p?.name || h.ten || '', tenCa: String(h.tenCa || '').trim(), vao: h.vao || '', ra: h.ra || '', caHien: noi?.ca || '' }); }
  return { coL, coTien, coQuen: !!L?.coQuen, ngay, caDai, tu: tuK, caChotHrm: caChotHrm(rows), hrmCo: Object.fromEntries(Object.entries(hrmCo).map(([k, s]) => [k, s.size])), tmCo, tvCo, nvCo, chCo, tong: { nv: ds.reduce((a, n) => a + (n.nv || 0), 0), ngay: ds.length, khop: ds.filter((n) => !n.lech).length, lech: ds.filter((n) => n.lech).length, dong: ds.reduce((a, n) => a + n.lech, 0), phieu: ds.reduce((a, n) => a + n.phieu, 0), duyet: ds.reduce((a, n) => a + n.duyet, 0), thu: ds.reduce((a, n) => a + n.thu, 0), chot: ds.reduce((a, n) => a + n.chot, 0), chotH: ds.reduce((a, n) => a + n.chotH, 0) } };
}

// ---- Phụ cấp thông ca cho ca CHỈ CÓ TRÊN HRM (anh Tiến 11/12/2026, chọn "cách 1"): người làm ca mà phiếu ca web không ghi tên,
// anh bấm "Chốt theo HRM" → ca HRM đó được tính như một ca đi làm khi xét thông ca (cùng luật phieuHrm: khác chi nhánh, từ 8 tiếng / ngày).
// Không tính ca Lela Box (anh Tiến 11/12: "Chỉ nhóm A"). caChotHrm(rows) = [{ e, d, ca: { report_id, shift, branch, in, out, gio } }].
const caChotHrm = (rows) => rows.filter((r) => r.kieu === 'hrm' && r.chot?.theo === 'hrm' && r.e && r.hrm && !r.hrmVi && r.cs !== 'LLB' && CS.includes(r.cs))
  .map((r) => ({ e: Number(r.e), d: r.d, ca: { report_id: 90000000 + (CS.indexOf(r.cs) + 1) * 10 + CA.indexOf(r.ca) + 1, shift: r.ca, branch: r.cs, in: r.hrm.vao || '', out: r.hrm.ra || '', gio: Number(r.hrm.gio) || 0, hrm: true } }));
// Danh sách thông ca mới = thông ca của máy chủ (chỉ xét ca web) + ca chốt theo HRM ghép với mọi ca web cùng ngày của người đó (W = app_bc_luong_ngay).
// Không có ca chốt theo HRM thì trả lại nguyên mảng cũ (trang khỏi tính lại phiếu).
export function thongCaChotHrm(B, W = [], thongCa = []) {
  const them = new Map();
  for (const x of B?.caChotHrm || []) { const k = `${x.e}|${x.d}`; (them.get(k) || them.set(k, []).get(k)).push(x.ca); }
  if (!them.size) return thongCa;
  const out = thongCa.filter((t) => !them.has(`${Number(t.employee_id)}|${t.date}`));
  for (const [k, hs] of them) {
    const [e, d] = [Number(k.split('|')[0]), k.split('|')[1]], cu = thongCa.find((t) => Number(t.employee_id) === e && t.date === d);
    const ws = cu ? cu.ca : W.filter((w) => Number(w.e) === e && w.d === d && Number(w.gio) > 0).map((w) => ({ report_id: w.r, shift: w.ca, branch: w.cs, in: w.in || '', out: w.out || '', gio: Number(w.gio) || 0 }));
    out.push({ employee_id: e, date: d, ca: [...ws, ...hs].sort((a, b) => String(a.in || '99').localeCompare(String(b.in || '99'))) });
  }
  return out;
}

// ---- Theo nhân viên (anh Tiến chốt 10/12/2026: "tổng hợp theo từng người cả tháng" + hàng lọc ở tiêu đề cột)
// Gom mọi dòng của tháng (B.ngay) theo người; cộng như bảng ngày (HRM gồm tiền mặt đã trả). KHÔNG tính lại luật — chỉ cộng các dòng đã tính.
// Chênh = (Lương + Cộng − Trừ − Phạt của HRM, KHÔNG tính phụ cấp ca — anh chọn "Bỏ phụ cấp ca khi so") − (Lương + Cộng − Trừ − Phạt của web);
// null khi người đó không có số HRM, hoặc lương web không nhân được (lương tháng / chưa có mức lương giờ).
export function theoNhanVien(B) {
  const m = new Map();
  for (const n of Object.values(B?.ngay || {})) for (const r of n.rows) {
    const g = maGon(r.code) || `e${r.e}`;
    if (!m.has(g)) m.set(g, { g, e: r.e ?? null, code: r.code, name: r.name, nhan: new Set(), rows: [] });
    const p = m.get(g); p.rows.push(r); if (p.e == null && r.e != null) p.e = r.e; if (!p.name && r.name) p.name = r.name;
    for (const x of r.nhan) if (['tv', 'nv', 'ft', 'tm', 'kdb', 'xem'].includes(x)) p.nhan.add(x); }
  const ds = [];
  for (const p of m.values()) {
    p.rows.sort((a, b) => String(a.d).localeCompare(String(b.d)) || CA.indexOf(a.ca) - CA.indexOf(b.ca) || CS.indexOf(a.cs) - CS.indexOf(b.cs));
    const w = { ca: 0, gio: 0, luong: 0, coLuong: true, phat: 0, cong: 0, tru: 0 }, h = { co: false, ca: 0, gio: 0, luong: 0, phat: 0, cong: 0, tru: 0, pc: 0, qi: 0, qo: 0, qTien: 0 };   // qi / qo = số lần quên check-in / check-out, qTien = tiền phạt hai khoản đó
    let lech = 0, phieu = 0, chot = 0;
    for (const r of p.rows) {
      if (r.kieu === 'lam' && r.web) { w.ca += 1; w.gio += Number(r.web.gio) || 0; if (r.web.luong == null) w.coLuong = false; else w.luong += Number(r.web.luong) || 0; }
      if (r.web) { w.phat += r.web.phat || 0; w.cong += r.web.cong || 0; w.tru += r.web.tru || 0; }
      if (r.hrm) { h.co = true; if (!r.hrm.khongCa && (r.hrm.vao || r.hrm.gio)) h.ca += 1; h.gio += r.hrm.gio || 0; h.luong += r.hrm.luong || 0; h.phat += r.hrm.phat || 0; h.cong += r.hrm.cong || 0; h.tru += r.hrm.tru || 0; h.pc += r.hrm.pc || 0;
        if (r.hrm.qi > 0) h.qi += 1; if (r.hrm.qo > 0) h.qo += 1; h.qTien += (r.hrm.qi || 0) + (r.hrm.qo || 0); }
      if (r.tienMat) { h.co = true; h.ca += 1; h.gio += r.tienMat.gio || 0; h.luong += r.tienMat.luong || 0; }
      if (r.lech.length) lech += 1; if (r.lechP.length) phieu += 1; if (r.chot?.duyet) chot += 1; }
    const chenh = h.co && w.coLuong && !p.nhan.has('ft') ? (h.luong + h.cong - h.tru - h.phat) - (w.luong + w.cong - w.tru - w.phat) : null;
    ds.push({ ...p, nhan: [...p.nhan], w, h, chenh, lech, phieu, chot, tt: lech ? 'lech' : phieu ? 'phieu' : chot ? 'chot' : 'khop' }); }
  return ds.sort((a, b) => String(a.code).localeCompare(String(b.code), 'vi', { numeric: true }));
}
const boDau = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
// Lọc (các ô lọc cùng lúc): Phạt / Cộng / Trừ / Phụ cấp ca: 'co' = tổng tháng > 0 · 'khong' = bằng 0; Chênh tính từ LUONG_LECH; Còn việc theo tt.
export function locNhanVien(ds, L = {}) {
  const q = boDau(L.q).trim(), cot = { quen: (p) => p.h.qi + p.h.qo, wPhat: (p) => p.w.phat, wCong: (p) => p.w.cong, wTru: (p) => p.w.tru, hPhat: (p) => p.h.phat, hCong: (p) => p.h.cong, hTru: (p) => p.h.tru, pc: (p) => p.h.pc };
  return ds.filter((p) => {
    if (q && !boDau(`${p.code} ${p.name}`).includes(q)) return false;
    for (const [k, f] of Object.entries(cot)) { if (L[k] === 'co' && !(f(p) > 0)) return false; if (L[k] === 'khong' && f(p) > 0) return false; }
    if (L.chenh) { const c = p.chenh; if (c == null) return false; if (L.chenh === 'lech' && Math.abs(c) < LUONG_LECH) return false; if (L.chenh === 'it' && c > -LUONG_LECH) return false; if (L.chenh === 'nhieu' && c < LUONG_LECH) return false; }
    if (L.viec && p.tt !== L.viec) return false;
    return true; });
}
