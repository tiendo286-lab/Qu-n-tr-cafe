// Chốt lương theo ngày (anh Tiến chốt 18/12/2026) — thẻ Theo nhân viên: mỗi lần xem MỘT người, cả tháng (bản thiết kế mục 7 "Theo nhân viên", phần việc 13).
// Hàm thuần, chạy trên trình duyệt. KHÔNG tính lại luật (vùng khoá 2): đọc dòng của bangLuongNgay, cách xử lý / việc máy của xuLy (qua nhomNgay — y như
// trang ngày), số sau chốt của sauTinh và sổ máy tháng (app_hrm_so_thang().so), rồi chỉ gom theo người:
//   · quetThang: quét tháng một lần (mỗi ngày: dòng theo thứ tự nhomNgay, khoá dòng, phần sau chốt nếu đã nạp sổ ngày) — dùng chung cho hai hàm dưới;
//   · dsNguoi: mọi người có dòng trong tháng + màu việc (đỏ > cam > tím), người còn việc lên trước rồi theo mã;
//   · motNguoi: khung người (nhãn, Ngày đã chốt x / y, Còn việc), bảng tháng Web | HRM | Chênh, dải ngày, từng ca (+ lịch sử HRM ca này), khoản ngoài ca;
//   · ngayDoc: ngày cần nạp sổ (app_bln_ngay_doc) để biết dòng đỏ / lịch sử: ngày 🔴 + ngày đã chốt có dòng của người đó trong dong_ls.
// Còn việc chỉ tính ngày trang ngày đang tính (như dải ngày): ngày đã chốt → đỏ (HRM đổi sau chốt) / tím (máy đang sửa); ngày 🟠 / 🔵 → cam (chưa chọn) /
// tím (máy sẽ làm sau khi chốt). Ngày ⚪ (chưa qua, còn buổi chưa duyệt, chờ file HRM đủ mới) chưa tính — ô trắng, dòng ca ghi lý do.
// Thẻ chỉ xem: chọn cách xử lý và Chốt ngày làm ở trang ngày.
import { maGon } from './bang_cong_hrm_tinh.js?v=2026.12.23.12';
import { oKhoan } from './bln_cuoi_tinh.js?v=2026.12.23.12';
import { KHOAN_HRM, dongKhoa, ghiChu, khoanDong, nhomNgay, sauTinh, soHrm, soWeb, tienDong, tienTc } from './bln_ngay_tinh.js?v=2026.12.23.12';
import { MAY_DANG, chuDoi, lsDong, tenViec } from './bln_sau_tinh.js?v=2026.12.23.12';

const num = (x) => Number(x) || 0;
const r2 = (x) => Math.round(num(x) * 100) / 100;
const dm = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;
const NHAN6 = ['tv', 'nv', 'ft', 'tm', 'kdb', 'xem'];   // nhãn của người: thử việc · nghỉ việc · lương tháng · trả ngoài · kế toán · chấm trên HRM
const nhomCua = (r) => maGon(r.code) || `e${r.e}`;      // như theoNhanVien: một người = mã gọn (bỏ số 0 đầu); không mã thì mã số web
const caCs = (r) => `${r.ca ? `Ca ${String(r.ca).toLowerCase()}` : 'không theo ca'} ${r.cs || ''}`.trim();
const cxOf = (ctx) => (typeof ctx === 'function' ? ctx : () => ctx || {});
const mucOf = (tt) => { const m = tt instanceof Map ? tt : new Map((tt || []).filter(Boolean).map((x) => [x.d, x])); return (d) => m.get(d) || null; };
// ngày chưa chốt đã qua ⚪ (cùng điều kiện với trangNgay: đã qua ngày, duyệt hết buổi, file HRM đã Tính lại lương sau ngày đó)
const sanSang = (d, m, homNay) => !m?.chot && (!homNay || String(d) < String(homNay)) && !(num(m?.chua_duyet) > 0) && !!m?.file_moi;
const viCho = (d, m, homNay) => (homNay && String(d) >= String(homNay) ? 'Ngày chưa qua' : num(m?.chua_duyet) > 0 ? `còn ${num(m.chua_duyet)} buổi chưa duyệt`
  : `Chờ file HRM được Tính lại lương sau ngày ${dm(d)}`);
// dòng chỉ chứa khoản ngoài ca (phiếu nhập tay, không có ca): không hiện ở bảng từng ca — khoản nằm ở cuối bảng
const chiKhoan = (r) => r.kieu === 'khoan' && !r.le && (r.items || []).length > 0 && r.items.every((i) => i.loai === 'tay_c' || i.loai === 'tay_t')
  && !(r.hrm && !r.hrm.khongCa && (num(r.hrm.gio) || r.hrm.vao)) && (r.hrm?.phieuDs || []).every((p) => KHOAN_HRM.test(p.khop || ''));

// ---- quét tháng: [{ d, m (mục ngày), rows (dòng bangLuongNgay của ngày), ds: [{ r, x (xuLy), dong (khoá dòng, trùng thêm #2…), g (người) }], sau }]
//      sau (ngày đã chốt có sổ đã nạp): { list: Map dòng → so sau chốt, ve: Set dòng đã về như lúc chốt, ls: lịch sử ngày, so: số lúc chốt }
//      ls = Map ngày → app_bln_ngay_doc (sổ đang nạp: null, lỗi: { loi }) · coFile = đã có file HRM đủ phần tiền · ds = các ngày của tháng (dải ngày)
export function quetThang({ B = null, ctx = null, tt = [], ls = null, coFile = true, ds = null } = {}) {
  const cx = cxOf(ctx), muc = mucOf(tt), docs = ls instanceof Map ? ls : new Map(), ngay = [], nguoi = new Map();
  for (const d of ds?.length ? ds : Object.keys(B?.ngay || {}).sort()) {
    const rows = B?.ngay?.[d]?.rows || [], c = { d, ...cx(d) }, m = muc(d), dsD = [], dem = new Map();
    for (const b of nhomNgay(rows, c)) for (const k of b.cs) k.rows.forEach((r, i) => {
      const g0 = dongKhoa(r), n = (dem.get(g0) || 0) + 1; dem.set(g0, n);
      dsD.push({ r, x: k.xl[i], dong: n > 1 ? `${g0}#${n}` : g0, g: nhomCua(r) }); });
    const doc0 = m?.chot ? docs.get(d) : null, doc = doc0 && !doc0.loi ? doc0 : null, st = doc ? sauTinh({ d, rows, ctx: c, doc, coFile }) : null;
    const I = { d, m, rows, ds: dsD, sau: st && { list: new Map(st.list.map((x) => [x.dong, x])), ve: new Set(st.dong.filter((x) => x.ve).map((x) => x.dong)), ls: st.ls, so: doc.so || [] } };
    ngay.push(I);
    for (const z of dsD) (nguoi.get(z.g) || nguoi.set(z.g, []).get(z.g)).push({ I, z });
  }
  return { ngay, nguoi };
}

// ---- việc sổ máy còn sống (chưa xong) của người ở ngày đã chốt, chia vào dòng: cùng cơ sở + cùng ca, không thì dòng đầu cùng cơ sở, không nữa thì dòng đầu.
//      Việc khoản ngoài ca (kh:) không tính vào ngày — khoản ở Cuối tháng và cuối bảng từng ca.
const laNguoi = (s, r) => (Number(r.e) > 0 ? Number(s.emp) === Number(r.e) : !(Number(s.emp) > 0) && maGon(s.ma) === maGon(r.code));
function ganSo(so, d, mine) {
  const out = new Map(mine.map((z) => [z, []]));
  if (!mine.length) return out;
  for (const s of so || []) {
    if (String(s.ngay) !== String(d) || /^kh:/.test(String(s.k)) || !MAY_DANG.includes(s.trang) || !laNguoi(s, mine[0].r)) continue;
    const z = mine.find((y) => y.r.cs === s.cs && (y.r.ca || '') === (s.ca || '')) || mine.find((y) => y.r.cs === s.cs) || mine[0];
    out.get(z).push(s);
  }
  return out;
}
const chuSo = (s) => { const t = tenViec(s);
  return s.trang === 'cho' ? `máy sẽ ${t}` : s.trang === 'da_lam' ? `máy đã ${t} — chờ file HRM mới` : s.trang === 'loi' ? `máy lỗi khi ${t}${s.loi ? `: ${s.loi}` : ''}` : `máy đang hoàn lại việc ${t}`; };

// ---- ô Việc của một dòng: { mau: 'khop'|'c'|'chon'|'cam'|'tim'|'do'|'khop_lai'|'trang', chu }
const goc = (x) => {   // như cột Xử lý của trang ngày
  if (x.con > 0) return { mau: 'cam', chu: x.ly };
  const tich = x.tich.filter((t) => t.bat).map((t) => t.chu);
  if (tich.length || x.goi.length) return { mau: 'tim', chu: [...(x.chon ? [x.chon.chu] : []), ...tich].join(' · ') };
  if (x.chon) return { mau: 'chon', chu: x.chon.chu };
  return { mau: x.nhom === 'c' ? 'c' : 'khop', chu: x.ly };
};
function viecDong(z, I, homNay, jobs) {
  const m = I.m;
  if (m?.chot) {
    if (I.sau) {
      const s = I.sau.list.get(z.dong);
      if (s?.trang === 'doi') { const sc = I.sau.so.find((y) => y.dong === z.dong); return { mau: 'do', chu: `🔴 HRM đổi sau chốt${s.doi?.length ? ` — ${chuDoi({ ...s, lucChot: !!sc?.dich })}` : ''}` }; }
      if (s?.trang === 'dang_sua') return { mau: 'tim', chu: jobs.length ? jobs.map(chuSo).join(' · ') : '🔒 Máy đang sửa lại' };
      if (s?.trang === 'cho_anh') return { mau: 'tim', chu: '🔒 Chờ anh sửa trên HRM' };
      if (I.sau.ve.has(z.dong)) { const kl = [...I.sau.ls].reverse().find((l) => l.dong === z.dong && l.loai === 'khop_lai'); return { mau: 'khop_lai', chu: `✓ Khớp lại${kl ? ` · ${dm(kl.luc)}` : ''}` }; }
    } else {   // chưa nạp sổ ngày: máy còn việc theo sổ tháng → tím; ngày 🔴 có dòng này trong dong_ls → đỏ
      if (jobs.length) return { mau: 'tim', chu: jobs.map(chuSo).join(' · ') };
      if (m.trang === 'doi' && (m.dong_ls || []).includes(z.dong)) return { mau: 'do', chu: '🔴 HRM đổi sau chốt' };
    }
    const b = goc(z.x); return b.mau === 'cam' ? { mau: 'c', chu: b.chu } : b;   // ngày đã chốt không còn chọn được — chữ xám
  }
  if (!sanSang(I.d, m, homNay)) return { mau: 'trang', chu: `⚪ ${viCho(I.d, m, homNay)}` };
  return goc(z.x);
}
// một ngày của một người: ô dải ngày, ô Việc + lịch sử HRM của từng dòng
function ngayNguoi(I, mine, homNay, so) {
  const jobs = I.m?.chot ? ganSo(so, I.d, mine) : new Map();
  const vs = mine.map((z) => viecDong(z, I, homNay, jobs.get(z) || [])), ls = mine.map((z) => (I.sau ? lsDong(I.sau.ls, z.dong, I.sau.so) : []));
  const co = (k) => vs.some((v) => v.mau === k);
  const o = homNay && String(I.d) > String(homNay) ? 'sau' : !mine.length ? '—' : I.m?.chot ? (co('do') ? 'do' : co('tim') ? 'tim' : 'khop')
    : !sanSang(I.d, I.m, homNay) ? 'trang' : co('cam') ? 'cam' : co('tim') ? 'tim' : 'trang';
  return { o, vs, ls, dem: o === 'sau' ? [] : I.m?.chot ? ['do', 'tim'] : sanSang(I.d, I.m, homNay) ? ['cam', 'tim'] : [] };
}
const theoNgay = (list) => { const m = new Map(); for (const { I, z } of list) (m.get(I.d) || m.set(I.d, []).get(I.d)).push(z); return m; };
const MAU = ['do', 'cam', 'tim'];

// ---- danh sách người: [{ g, e, ma, ten, viec: 'do'|'cam'|'tim'|'' }] — người còn việc lên trước, rồi theo mã
export function dsNguoi(o = {}) {
  const Q = o.q || quetThang(o), homNay = o.homNay || '', out = [];
  for (const [g, list] of Q.nguoi) {
    const byD = theoNgay(list), cs = new Set();
    for (const I of Q.ngay) { const mine = byD.get(I.d); if (mine) cs.add(ngayNguoi(I, mine, homNay, o.so).o); }
    const r0 = list.find((y) => y.z.r.name)?.z.r || list[0].z.r;
    out.push({ g, e: list.map((y) => Number(y.z.r.e)).find((x) => x > 0) || null, ma: String(r0.code ?? ''), ten: r0.name || '', viec: MAU.find((k) => cs.has(k)) || '' });
  }
  return out.sort((a, b) => (a.viec ? 0 : 1) - (b.viec ? 0 : 1) || a.ma.localeCompare(b.ma, 'vi', { numeric: true }));
}

// ---- một người cả tháng. g = khoá người của dsNguoi (hoặc e = mã số web) · so = sổ máy tháng · khoan = khoản ngoài ca của tháng (app_bc_hrm_khoan)
//      · kh = trạng thái khoản (buoc7().kh). Trả null khi người không có dòng nào trong tháng.
//      thang.web / thang.hrm = { ca, gio, luong, phat, cong, tru, quen, tc, thuc } — cộng không gồm tiền ăn thông ca (cột riêng); thực nhận = lương + cộng − trừ − phạt;
//      quen (HRM) = { n lần thiếu check in / check out, tiền }; hrm.tm = phần tiền mặt đã trả (người trả ngoài); chenh = HRM − Web từng cột ('lương tháng' / null)
export function motNguoi(o = {}) {
  const Q = o.q || quetThang(o), homNay = o.homNay || '';
  const g = o.g != null ? String(o.g) : [...Q.nguoi].find(([, l]) => l.some((y) => Number(y.z.r.e) === Number(o.e)))?.[0];
  const list = g != null ? Q.nguoi.get(g) : null;
  if (!list?.length) return null;
  const r0 = list.find((y) => y.z.r.name)?.z.r || list[0].z.r, e = list.map((y) => Number(y.z.r.e)).find((x) => x > 0) || null;
  const nhan = NHAN6.filter((k) => list.some((y) => (y.z.r.nhan || []).includes(k)));
  const byD = theoNgay(list), dai = [], viec = [], ca = [], chot = { x: 0, y: 0, con: [] };
  for (const I of Q.ngay) {
    const mine = byD.get(I.d) || [], t = ngayNguoi(I, mine, homNay, o.so);
    dai.push({ d: I.d, o: t.o, sua: t.ls.some((x) => x.length > 0) });
    if (t.o !== 'sau' && t.o !== '—') { chot.y += 1; if (I.m?.chot) chot.x += 1; else chot.con.push(I.d); }
    mine.forEach((z, i) => {
      const v = t.vs[i], r = z.r;
      if (t.dem.includes(v.mau)) viec.push({ d: I.d, mau: v.mau, chu: `${caCs(r)} · ${v.chu}` });
      if (chiKhoan(r) || (r.le && ['khop', 'c', 'chon', 'trang'].includes(v.mau))) return;
      const td = tienDong(r), K = khoanDong(r), gc = ghiChu(r), h = r.hrm && !r.hrm.khongCa ? r.hrm : null;
      const luong = td.web == null ? null : td.web - (K.w.cong - K.w.tru), hrm = td.hrm == null ? null : td.hrm - (K.h.cong - K.h.tru);   // khoản ngoài ca: ở cuối bảng
      ca.push({ d: I.d, ca: r.ca || '', cs: r.cs || '', kieu: r.kieu || '', nhan: r.nhan || [], dong: z.dong, ghi: gc.chu, do: gc.do,
        gio: { w: r.kieu === 'lam' ? r2(r.web?.gio) : null, h: h ? r2(h.gio) : r.tienMat ? r2(r.tienMat.gio) : null },
        luong, hrm, tc: tienTc(r, I.rows), chenh: luong == null || hrm == null ? null : hrm - luong, chot: !!I.m?.chot, viec: v, ls: t.ls[i] });
    });
  }
  // bảng tháng (như thẻ cũ: số ca, giờ, lương, phạt, cộng, trừ của web và HRM; HRM gồm tiền mặt đã trả) + tiền ăn thông ca, thiếu check in / out, thực nhận
  const w = { ca: 0, gio: 0, luong: 0, coLuong: true, phat: 0, cong: 0, tru: 0, tc: 0 };
  const h = { co: false, ca: 0, gio: 0, luong: 0, phat: 0, cong: 0, tru: 0, tc: 0, tm: 0, tmCa: 0, qn: 0, qt: 0 };
  for (const { I, z } of list) { const r = z.r; if (r.le) continue;
    if (r.kieu === 'lam' && r.web) { w.ca += 1; w.gio += num(r.web.gio); if (r.web.luong == null) w.coLuong = false; else w.luong += num(r.web.luong); }
    if (r.web) { w.phat += num(r.web.phat); w.cong += soWeb(r).cong; w.tru += num(r.web.tru); }
    w.tc += num(tienTc(r, I.rows).tien);
    if (r.hrm) { const H = soHrm(r); h.co = true; if (!r.hrm.khongCa && (r.hrm.vao || r.hrm.gio)) h.ca += 1;
      h.gio += num(r.hrm.gio); h.luong += num(r.hrm.luong); h.phat += num(r.hrm.phat); h.cong += H.cong; h.tru += num(r.hrm.tru); h.tc += H.tc;
      if (num(r.hrm.qi) > 0) h.qn += 1; if (num(r.hrm.qo) > 0) h.qn += 1; h.qt += num(r.hrm.qi) + num(r.hrm.qo); }
    if (r.tienMat) { h.co = true; h.ca += 1; h.gio += num(r.tienMat.gio); h.luong += num(r.tienMat.luong); h.tm += num(r.tienMat.luong); h.tmCa += 1; } }
  const web = { ca: w.ca, gio: r2(w.gio), luong: w.coLuong ? w.luong : null, phat: w.phat, cong: w.cong, tru: w.tru, quen: null, tc: w.tc,
    thuc: w.coLuong ? w.luong + w.cong - w.tru - w.phat : null };
  const hrmT = h.co ? { ca: h.ca, gio: r2(h.gio), luong: h.luong, phat: h.phat, cong: h.cong, tru: h.tru, quen: { n: h.qn, tien: h.qt }, tc: h.tc,
    thuc: h.luong + h.cong - h.tru - h.phat, tm: h.tmCa ? { ca: h.tmCa, tien: h.tm } : null } : null;
  const chenh = nhan.includes('ft') ? 'lương tháng' : !hrmT ? null : { ca: hrmT.ca - web.ca, gio: r2(hrmT.gio - web.gio), luong: web.luong == null ? null : hrmT.luong - web.luong,
    phat: hrmT.phat - web.phat, cong: hrmT.cong - web.cong, tru: hrmT.tru - web.tru, quen: null, tc: hrmT.tc - web.tc, thuc: web.thuc == null ? null : hrmT.thuc - web.thuc };
  const khoan = !e ? [] : (o.khoan || []).filter((k) => Number(k.e) === e).sort((a, b) => String(a.d).localeCompare(String(b.d)) || num(a.id) - num(b.id))
    .map((k) => { const s = (o.kh || []).find((x) => Number(x.id) === Number(k.id)) || {}; return { id: k.id, d: k.d, cs: k.cs, cong: !!k.cong, tien: num(k.tien), ly_do: k.ly_do || '', o: oKhoan(s) }; });
  return { g, e, ma: String(r0.code ?? ''), ten: r0.name || '', nhan, chot, viec, thang: { web, hrm: hrmT, chenh }, dai, ca, khoan };
}

// ---- ngày cần nạp sổ (app_bln_ngay_doc) cho thẻ: ngày 🔴 (để danh sách biết ai đỏ) + ngày đã chốt có dòng của người đang xem trong dong_ls (lịch sử, "sửa")
//      p = { e, ma } của người đang xem (null = chỉ ngày 🔴). Khoá dòng: người|mã|cơ sở|ca|kiểu (dongKhoa) — người có mã số web thì so mã số, không thì so mã.
const dongCuaNguoi = (dong, p) => { const [e0, ma0] = String(dong).split('#')[0].split('|');
  return Number(p.e) > 0 ? Number(e0) === Number(p.e) : !(Number(e0) > 0) && ma0 === maGon(p.ma); };
export function ngayDoc({ tt = [], p = null } = {}) {
  const ds = tt instanceof Map ? [...tt.values()] : tt || [];
  return ds.filter((m) => m?.chot && (m.trang === 'doi' || (p && (m.dong_ls || []).some((x) => dongCuaNguoi(x, p))))).map((m) => m.d).sort();
}
