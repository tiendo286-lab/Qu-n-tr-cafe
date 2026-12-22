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

// ---- 0.2.0 (phần 3, anh Tiến chốt 15/12/2026): máy sửa HRM cho tuần đã Chốt tuần — lịch bỏ ca, phiếu x2 / trừ, Tính lại lương.
// Mã HRM ở dòng phụ "<mã>·email" của khung Xếp lịch: lấy đoạn trước dấu · đầu tiên; đúng chuỗi (không phân biệt hoa thường),
// hoặc cùng số khi cả hai là số (bỏ số 0 đầu: "002" = "2"). "112" ≠ "12" (Review Focus 3).
export function khopMa(meta, ma) {
  const a = String(meta ?? '').split('·')[0].trim().toUpperCase(), b = String(ma ?? '').trim().toUpperCase();
  if (!a || !b) return false;
  if (a === b) return true;
  return /^\d+$/.test(a) && /^\d+$/.test(b) && Number(a) === Number(b);
}
// Cột ngày ở Lịch làm việc HRM: "T2 - 14/12" … "CN - 20/12"
export function thuCot(d) {
  const t = new Date(`${d}T00:00:00Z`), w = t.getUTCDay();
  return `${w === 0 ? 'CN' : 'T' + (w + 1)} - ${d.slice(8, 10)}/${d.slice(5, 7)}`;
}
// Bản tiện ích trên đĩa (manifest.json, cài dạng "unpacked") khác bản đang chạy → tự tải lại, anh không phải bấm.
export const canTaiLai = (dia, dang) => /^\d+(\.\d+){1,3}$/.test(String(dia ?? '')) && String(dia) !== String(dang ?? '');
// Lượt máy sửa HRM (mỗi 15 phút): lịch bật, máy sửa bật (mặc định bật), không chen lượt lấy file 08:30 đang tới giờ;
// lượt trước lỗi thì 1 giờ sau mới thử lại.
// Dọn file anh tự tải tay từ trang HRM / IVT / Fabi (anh Tiến chốt 22/12/2026): tiện ích xoá hẳn (Chrome không cho bỏ vào Thùng rác),
// chỉ file nằm thẳng trong thư mục Tải về (Downloads), đã tải xong quá 1 ngày. File ở chỗ khác / nguồn khác không đụng.
export const DON_SAU_MS = 24 * 3600 * 1000;
const NGUON_DON = /^(blob:)?https:\/\/(hrm|cdn-hrm|ivt|fabi)\.ipos\.vn\//;
export function fileCanDon(d, now = Date.now()) {
  if (!d || d.state !== 'complete' || d.exists === false) return false;
  const tu = (u) => NGUON_DON.test(String(u || ''));
  const url = String(d.url || '');
  if (!(tu(url) || tu(d.finalUrl) || (/^(data:|blob:null\/)/.test(url) && tu(d.referrer)))) return false;
  if (!/[\\/]Downloads[\\/][^\\/]+$/.test(String(d.filename || ''))) return false;
  const luc = Date.parse(d.endTime || d.startTime || '');
  return Number.isFinite(luc) && now - luc >= DON_SAU_MS;
}
export const denLuotMay = (s, now = Date.now()) => !!s.enabled && s.may !== false && !denGio(s, now) && (!s.mayLoiAt || now - s.mayLoiAt >= THU_LAI_MS);

// Các hàm dưới được CHÉP Y HỆT vào hrm_page.js (trang HRM phải tự chứa) — test.mjs kiểm hai bản giống nhau.
// Mã sổ ở cuối ghi chú phiếu máy lập: "… · M123" → "M123" (như timMaSo của web).
function maGhiChu(s) {
  const m = /·\s*(M\d+)\s*$/.exec(String(s ?? ''));
  return m ? m[1] : null;
}
// Bảng lương HRM: chỉ bấm Tính lại lương (viec) / sửa lịch, phiếu khi đọc đủ mọi dòng (tong = "Tổng N") và dòng nào cũng "Chưa gửi phiếu lương".
function chuaGui(ds, tong, viec = 'bấm Tính lại lương') {
  const a = (ds || []).map((x) => String(x ?? '').trim()), khac = a.filter((x) => x !== 'Chưa gửi phiếu lương');
  if (!a.length) return { duoc: false, vi: `Bảng lương HRM kỳ này chưa có dòng nào — máy không ${viec}.` };
  if (Number(tong) !== a.length) return { duoc: false, vi: `Mới đọc được ${a.length}/${tong} dòng bảng lương HRM — máy không ${viec}.` };
  if (khac.length) return { duoc: false, vi: `HRM có ${khac.length} dòng "${khac[0] || 'trống'}" — máy không ${viec}.` };
  return { duoc: true, vi: '' };
}
// Bước 2 của "Thêm từ Excel": chữ các nút. HRM báo "Hợp lệ (n)" đúng số dòng file, không có "Không hợp lệ (k)" / "Lỗi (k)" k > 0.
function hopLeDu(chu, n) {
  let hop = null, loi = 0;
  for (const x of chu || []) {
    const m = /^(Hợp lệ|Không hợp lệ|Lỗi)\s*\((\d+)\)$/.exec(String(x ?? '').trim());
    if (m && m[1] === 'Hợp lệ') hop = Number(m[2]);
    else if (m) loi += Number(m[2]);
  }
  return Number(n) > 0 && hop === Number(n) && loi === 0;
}
// Hàng ca ở Lịch làm việc HRM (ô đầu hàng "Ca Sáng06:45 - 12:30") khớp tên + giờ hàng ca thường (bỏ khoảng trắng, không phân biệt hoa thường).
function cungHang(chu, ca, caGio) {
  const g = (x) => String(x ?? '').replace(/\s+/g, '').toLowerCase();
  return !!g(ca) && !!g(caGio) && g(chu) === g(ca) + g(caGio);
}
// Danh sách nhân viên HRM (dòng { ma, email, ten } tiện ích đọc ở trang /employee) → { mã cần: { ma, email, ten } } cho các mã có đúng một người
// và email hợp lệ (HRM bắt buộc cột Email NV khi Thêm từ Excel — thử thật 16/12). Hai người cùng mã → dừng, không đoán. Mã không thấy → không có trong kết quả.
function chonNhanVien(ds, ma) {
  const nv = {};
  for (const c of ma || []) {
    const k = (ds || []).filter((x) => khopMa(x.ma, c));
    if (k.length > 1) throw Error(`Danh sách nhân viên HRM có ${k.length} người mã ${c} — máy không đoán.`);
    const email = String(k[0]?.email ?? '').trim();
    if (k.length && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nv[c] = { ma: String(k[0].ma).trim(), email, ten: String(k[0].ten ?? '').trim() };
  }
  return nv;
}
// Giờ ở cuối thông báo chuông HRM ("… kỳ lương 01/12/2026 - 31/12/2026 15/12/2026 23:35") → "2026-12-15 23:35" (ngày-giờ cuối cùng); không có → null.
function gioThongBao(s) {
  const a = [...String(s ?? '').matchAll(/(\d{2})\/(\d{2})\/(\d{4})\s*(\d{2}):(\d{2})/g)].at(-1);
  return a ? `${a[3]}-${a[2]}-${a[1]} ${a[4]}:${a[5]}` : null;
}
// Thông báo "Tải xuống lương theo công ty" của kỳ ky mà giờ từ (sau − 2 phút) trở đi — sau = giờ VN lúc bấm Xuất (lệch đồng hồ máy ≤ 2 phút).
// Chuông xếp mới trước: lấy cái đầu tiên khớp. Trả vị trí; không có → −1 (bản xuất cũ, kể cả anh xuất tay trước đó, không nhận).
function chonThongBao(ds, ky, sau) {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(String(sau ?? ''))) return -1;
  const tu = new Date(Date.parse(sau.replace(' ', 'T') + ':00Z') - 120000).toISOString().slice(0, 16).replace('T', ' ');
  return (ds || []).findIndex((t) => /^Tải xuống lương theo công ty/.test(String(t ?? '')) && String(t).includes(`kỳ lương ${ky}`) && (gioThongBao(t) || '') >= tu);
}
// 0.3.0 (bước 2, anh Tiến chốt 17/12/2026): bù giờ quên chấm công ở Bảng chấm công HRM.
// Một khối giờ trong ô ngày: "06:55 - QCO" (quên chấm ra) / "QCI - 12:30" (quên chấm vào) / "06:55 - 12:35" (đủ) → { vao, ra, quen };
// chữ khác (quên cả hai, nhiều khối liền nhau, nghỉ…) → null: máy không bấm.
function oQuen(chu) {
  const m = /^(?:(\d{1,2}):(\d{2})|(QCI))\s*-\s*(?:(\d{1,2}):(\d{2})|(QCO))$/.exec(String(chu ?? '').trim());
  if (!m || (m[3] && m[6])) return null;
  const g = (h, p) => (h == null ? null : Number(h) <= 23 && Number(p) <= 59 ? `${h.padStart(2, '0')}:${p}` : undefined);
  const vao = g(m[1], m[2]), ra = g(m[4], m[5]);
  if (vao === undefined || ra === undefined) return null;
  return { vao, ra, quen: m[3] ? 'vao' : m[6] ? 'ra' : null };
}
// Nút tuần ở ô chọn kỳ của Bảng chấm công ("Tuần 51/2026 14/12 – 20/12"): thứ Hai và Chủ nhật của tuần có ngày d ("YYYY-MM-DD").
function tuanNhan(d) {
  const t = Date.parse(`${d}T00:00:00Z`), lui = (new Date(t).getUTCDay() + 6) % 7;
  const dm = (x) => { const s = new Date(x).toISOString(); return `${s.slice(8, 10)}/${s.slice(5, 7)}`; };
  return { dau: dm(t - lui * 864e5), cuoi: dm(t + (6 - lui) * 864e5) };
}
// Ca ở hộp Thông tin công ("Ca Sáng [06:45-12:30]") là ca HRM của việc: bỏ khoảng trắng, không phân biệt hoa thường, bắt đầu bằng
// caHrm rồi hết chữ hoặc tới "[" (không nhận "Ca Sáng Full …" cho "Ca Sáng"). caHrm rỗng (web không ghi ca) → không kiểm.
function caKhop(chu, caHrm) {
  const g = (x) => String(x ?? '').normalize('NFC').replace(/\s+/g, '').toLowerCase(), a = g(chu), b = g(caHrm);
  return !b || (a.startsWith(b) && (a.length === b.length || a[b.length] === '['));
}
// 0.4.0 (phần 4, anh Tiến chốt 17/12/2026): ô đầu hàng ca ở Lịch làm việc HRM ("Ca Sáng06:45 - 12:30") → { ca, caGio } để lệnh lich tìm lại
// đúng hàng bằng cungHang. Không có giờ "hh:mm - hh:mm" ở cuối, hoặc chỉ có giờ (không tên ca) → null: máy không đoán.
function tachHang(chu) {
  const m = /^(.*?\S)\s*(?<!\d)(\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2})$/.exec(String(chu ?? '').trim());
  return m ? { ca: m[1].trim(), caGio: m[2] } : null;
}
export { maGhiChu, chuaGui, hopLeDu, cungHang, chonNhanVien, gioThongBao, chonThongBao, oQuen, tuanNhan, caKhop, tachHang };

// Việc một lượt (viecMay của web) → các bước máy bấm trên HRM, theo thứ tự lịch → gỡ mọi lịch (đổi quán, 0.4.0) → xoá phiếu → lập phiếu → bù giờ (rà soát M3: tuần Đồng ý lại
// có phiếu cũ phải xoá và phiếu mới thay — xoá trước, kẻo HRM có cả hai cùng lúc / xoá lỗi để lại hai phiếu; rà soát cuối 17/12 I2: bù giờ bấm nhiều
// trên Bảng chấm công nên làm SAU CÙNG — lỗi thì dừng lượt nhưng phiếu tiền của tuần đã lập rồi).
// tim = phiếu cần tìm theo mã sổ (trước khi lập: lượt trước đã lập rồi đứt thì không lập lại; sau khi lập / xoá: kiểm lại).
// Bước thiếu số liệu có loi → máy báo lỗi việc đó, không bấm gì.
export function buocMay(V) {
  const GOC = 'https://hrm.ipos.vn/', nhan = (m) => kyThang(m).nhan, dm = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;
  const ngayOk = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d ?? '')), ky = [...new Set(V?.thang || [])].filter(hopThang).map(nhan), out = [];
  for (const l of V?.lich || []) {
    const ma = String(l.ma ?? '').trim();
    // lam = việc mới (đếm lần thử, "có sẵn" khi HRM đã đúng như cần) / Hoàn lại; web cũ không gửi lam: thêm = việc mới, gỡ = Hoàn lại (như 0.3.x)
    const b = { lenh: 'lich', url: GOC + 'work-schedule?view=SHIFT', ids: [Number(l.id)], lam: l.lam ?? !!l.them, args: { cs: l.cs, ngay: l.ngay, ca: l.ca, caGio: l.caGio, ma, them: !!l.them },
      vi: `${l.them ? 'Thêm' : 'Gỡ'} lịch ${l.ca || '?'} ${dm(l.ngay)} · mã ${ma} · ${l.cs}` };
    if (!l.ca || !l.caGio || !l.cs || !ma || !ngayOk(l.ngay)) b.loi = 'Việc lịch thiếu hàng ca / chi nhánh / mã / ngày — máy không làm.';
    out.push(b);
  }
  for (const l of V?.golich || []) {   // 0.4.0 đổi quán: gỡ MỌI lịch của người ở chi nhánh ngày đó (việc mới); Hoàn lại thêm lại đúng các hàng đã gỡ
    const ma = String(l.ma ?? '').trim(), them = !!l.them, hang = Array.isArray(l.hang) ? l.hang : null;
    const b = { lenh: 'golich', url: GOC + 'work-schedule?view=SHIFT', ids: [Number(l.id)], lam: l.lam ?? !them, args: { cs: l.cs, ngay: l.ngay, ma, them, hang },
      vi: them ? `Thêm lại lịch ${dm(l.ngay)} · mã ${ma} · ${l.cs} (${(hang || []).length} hàng)` : `Gỡ mọi lịch ${dm(l.ngay)} · mã ${ma} · ${l.cs}` };
    if (!l.cs || !ma || !ngayOk(l.ngay)) b.loi = 'Việc gỡ lịch thiếu chi nhánh / mã / ngày — máy không làm.';
    else if (them && (!hang?.length || hang.some((h) => !h?.ca || !h?.caGio))) b.loi = 'Việc thêm lại lịch thiếu hàng ca đã gỡ — máy không làm.';
    out.push(b);
  }
  for (const x of V?.xoaPhieu || []) {
    const ok = ['plus', 'minus'].includes(x.trang) && x.cs && /^M\d+$/.test(String(x.maSo ?? '')) && ngayOk(x.ngay), k = ok ? nhan(String(x.ngay).slice(0, 7)) : '';
    const b = { lenh: 'xoaphieu', url: GOC + 'salary/' + x.trang, ids: [Number(x.id)], args: { trang: x.trang, cs: x.cs, ky: k, maSo: x.maSo },
      tim: { cs: x.cs, ky: [k], ma: [x.maSo] }, vi: `Xoá phiếu ${x.maSo} · ${x.cs}` };
    if (!ok) b.loi = 'Việc xoá phiếu thiếu trang / chi nhánh / mã sổ / ngày — máy không làm.';
    out.push(b);
  }
  for (const p of V?.phieu || []) {   // dong = dòng sổ của file; file dựng sau khi tiện ích đọc email ở Danh sách nhân viên HRM (web filePhieuMay)
    const ids = (p.ids || []).map(Number), dong = Array.isArray(p.dong) ? p.dong : null;
    const b = { lenh: 'phieu', url: GOC + 'salary/' + p.trang, ids, args: { trang: p.trang, cs: p.cs, loaiPhieu: p.loaiPhieu, ten: p.ten, n: Number(p.n) },
      dong, ma: [...new Set((dong || []).map((r) => String(r?.ma ?? '').trim()))], tim: { cs: p.cs, ky, ma: ids.map((id) => 'M' + id) },
      vi: `Lập ${p.n} phiếu ${p.trang === 'plus' ? 'cộng' : 'trừ'} · ${p.cs}` };
    if (!['plus', 'minus'].includes(p.trang) || !p.cs || !p.loaiPhieu || !dong || !ky.length) b.loi = 'Việc phiếu thiếu trang / chi nhánh / loại phiếu / dòng phiếu / kỳ lương — máy không làm.';
    else if (!ids.length || ids.length !== Number(p.n) || dong.length !== ids.length || dong.some((r, i) => Number(r?.id) !== ids[i])) b.loi = `File phiếu có số dòng (${p.n}) khác số việc (${ids.length}) — máy không làm.`;
    else if (b.ma.some((m) => !m)) b.loi = 'Dòng phiếu thiếu mã nhân viên — máy không làm.';
    out.push(b);
  }
  // bù cả ca xếp sau mọi bù giờ (rà soát cuối 22/12): lượt chạy thử dừng ở bù cả ca không chặn bù giờ cùng lượt; sort giữ thứ tự sổ trong mỗi nhóm
  for (const g of [...(V?.gio || [])].sort((a, b) => (a?.ben === 'ca') - (b?.ben === 'ca'))) {   // 0.3.0: bù giờ quên chấm công — Bảng chấm công › ô quên › Sửa công; lý do trên HRM kết thúc bằng mã sổ
    const ma = String(g.ma ?? '').trim(), ben = g.ben === 'vao' ? 'vào' : 'ra', gioOk = (x) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(x ?? ''));
    if (g.ben === 'ca') {   // 0.6.0 (anh Tiến chốt 22/12): bù CẢ CA thiếu chấm công — ô có lịch HRM chưa có công; vào – ra theo phiếu ca web; phạt quên do anh chọn
      const b = { lenh: 'gio', url: GOC + 'timesheet', ids: [Number(g.id)], lam: true,
        args: { cs: g.cs, ngay: g.ngay, ma, ben: 'ca', vao: g.vao, ra: g.ra, phat: g.phat, caHrm: String(g.caHrm ?? ''), tg: String(g.tg ?? ''), ly: `Bù cả ca theo phiếu ca web — anh Tiến chọn · ${g.maSo}` },
        vi: `Bù cả ca ${g.vao}–${g.ra} ${dm(g.ngay)} · mã ${ma} · ${g.cs}${g.phat === true ? ' · phạt quên' : ''}` };
      if (!g.cs || !ma || !ngayOk(g.ngay) || !gioOk(g.vao) || !gioOk(g.ra) || !(g.ra > g.vao) || typeof g.phat !== 'boolean' || !/^M\d+$/.test(String(g.maSo ?? '')) || g.maSo !== `M${Number(g.id)}`)
        b.loi = 'Việc bù cả ca thiếu chi nhánh / mã / ngày / giờ vào – ra / phạt / mã sổ — máy không làm.';
      out.push(b);
      continue;
    }
    const b = { lenh: 'gio', url: GOC + 'timesheet', ids: [Number(g.id)], lam: true,
      args: { cs: g.cs, ngay: g.ngay, ma, ben: g.ben, gio: g.gio, cu: g.cu, caHrm: String(g.caHrm ?? ''), ly: `Bù giờ ${ben} theo phiếu ca web · ${g.maSo}` },
      vi: `Bù giờ ${ben} ${g.gio} ${dm(g.ngay)} · mã ${ma} · ${g.cs}` };
    if (!g.cs || !ma || !ngayOk(g.ngay) || !['ra', 'vao'].includes(g.ben) || !gioOk(g.gio) || !gioOk(g.cu) || !/^M\d+$/.test(String(g.maSo ?? '')) || g.maSo !== `M${Number(g.id)}`)
      b.loi = 'Việc bù giờ thiếu chi nhánh / mã / ngày / bên / giờ / mã sổ — máy không làm.';
    out.push(b);
  }
  return out;
}
