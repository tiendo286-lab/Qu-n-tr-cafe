// Chốt lương theo ngày (anh Tiến chốt 18/12/2026) — phép tính của trang Đối soát lương HRM theo ngày. Hàm thuần, chạy trên trình duyệt.
// KHÔNG tính lại luật (vùng khoá 2): đọc dòng của bangLuongNgay (bang_luong_ngay_tinh.js) và việc máy của viecTuan (hrm_tuan_tinh.js), rồi chỉ:
//   · chia mỗi dòng vào một nhóm: khớp · C (tự theo HRM, chữ xám) · B (anh chọn một nút trước khi chốt) · A (máy sửa HRM — ô tích tím);
//   · dựng khoá các nút chọn (lưu bằng app_bc_hrm_xong như khoá Duyệt / Thử việc / Chốt theo HRM cũ), số đích lúc chốt, tiền từng dòng;
//   · gom ngày theo ca × cơ sở (luôn đủ 3 ca × 4 cơ sở), trạng thái ngày, số lúc chốt gửi máy chủ.
import { TC_GIO, maGon } from './bang_cong_hrm_tinh.js?v=2026.12.30.4';
import { CA, CS, THU_TOI_DA, khoaChotHrm, khoaThu, khoaThua } from './bang_luong_ngay_tinh.js?v=2026.12.30.4';
import { PHAT_BU_CA, PHAT_HRM_CA, anhHrm, banViec, cungViec, hangCa, laBuCa, laGo, laHoan, laKieuB, soVoiSo, viecBuCa, viecKieuB, viecTuan, viecVoiB } from './hrm_tuan_tinh.js?v=2026.12.30.4';
import { lsNgay, sauNgay, soSauChot, suaLai } from './bln_sau_tinh.js?v=2026.12.30.4';

export const GIO_HOI = 2;        // giờ: |giờ HRM − giờ web| từ ngần này trở lên thì anh phải chọn (dưới thì tự theo HRM — nhóm C)
export const TC_CUNG = 25000;    // làm 2 ca cùng cơ sở: HRM tự cộng 25.000đ tiền ăn thông ca (không phải việc máy)
const CS4 = ['LHP', 'ĐK', 'HS', 'LL'];
const KIEU = ['lam', 'nghi', 'hrm', 'khoan'];
const num = (x) => Number(x) || 0;
const vnd = (n) => Math.round(num(n)).toLocaleString('vi-VN');
const h2 = (n) => num(n).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const dm = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;
const ngay8 = (d) => String(d ?? '').replace(/-/g, '');
const bam = (s, mod) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % mod, 7);
const lau = (g) => { const p = Math.round(g * 60), h = Math.floor(p / 60), m = p % 60; return h ? `${h} giờ${m ? ` ${m} phút` : ''}` : `${m} phút`; };
// cùng cách dựng số người / vị trí với khoaChot (bang_luong_ngay_tinh.js): người có trên web theo mã số, người chỉ có trên HRM theo mã băm
const soMa = (r) => (Number(r.e) > 0 ? Number(r.e) : 900000000 + bam(String(r.code || ''), 99999989));
const viTri = (r) => (CA.indexOf(r.ca) + 1) * 100 + (CS.indexOf(r.cs) + 1) * 10 + KIEU.indexOf(r.kieu) + 1;
const goc = (r) => `${soMa(r)}:${ngay8(r.d)}:${viTri(r)}`;

// ---- khoá
// Khoá dòng (số lúc chốt, lịch sử): người · mã (chỉ khi không có người trên web) · cơ sở · ca · kiểu dòng. Trùng trong ngày → thêm #2, #3 (theo thứ tự nhomNgay).
export const dongKhoa = (r) => `${Number(r.e) > 0 ? Number(r.e) : 0}|${Number(r.e) > 0 ? '' : maGon(r.code)}|${r.cs || ''}|${r.ca || '-'}|${r.kieu || ''}`;
// Khoá chọn mới — đúng dạng app_bc_hrm_xong nhận (chữ đầu + 1–4 đoạn số), đoạn 8 số đầu tiên là ngày để máy chủ khoá theo ngày.
const LOAI_TS = ['gio', 'khongca', 'them', 'thieu', 'tm', 'phieu', 'ma', 'bo', 'ft'];
export const khoaTuSua = (r, loai) => `bla:${goc(r)}:${LOAI_TS.indexOf(loai) + 1}`;   // "Anh tự sửa / tự thêm / tự xoá / tự làm trên HRM"
export const khoaGiuPhat = (r) => `blg:${goc(r)}`;                                     // "Giữ phạt HRM"
export const khoaGoLich = (r) => `blg:${goc(r)}:1`;                                    // "Máy gỡ lịch" (kiểu B: web không ghi gì mà HRM phạt)
export const khoaBuCa = (r, phat) => `blq:${goc(r)}:${phat ? 2 : 1}`;                  // "Máy bù cả ca · không phạt" (1) / "· phạt quên 40.000đ" (2) — anh Tiến 22/12
export const khoaPhieuGiu = (r, i) => `blp:${goc(r)}:${Number(i) || 0}`;              // "Phiếu đúng — giữ" (phiếu thứ i trên HRM của dòng)
export const khoaKhongTm = (r) => `blk:${goc(r)}`;                                     // "Không phải trả ngoài"
export const khoaBoTich = (d, k) => `blb:${ngay8(d)}:${bam(k, 999999999989)}`;         // bỏ tích một việc máy (k = khoá việc, băm thành số)

// ---- chữ chấm công thiếu (anh dặn 18/12: chỉ dùng đúng ba chữ). coLich = ca đó có lịch (web ghi đi làm).
export const chuThieu = (h, coLich) => {
  if (!h || h.khongCa) return coLich ? 'Thiếu chấm công' : '';
  const vao = !!String(h.vao ?? '').trim(), ra = !!String(h.ra ?? '').trim();
  if (vao && !ra) return 'Thiếu check out';
  if (!vao && ra) return 'Thiếu check in';
  return !vao && !ra && coLich ? 'Thiếu chấm công' : '';
};

// ---- việc máy của một ngày (kết quả viecTuan đã tính cho tuần)
export const viecNgay = (V, d) => { const o = (ds) => (ds || []).filter((x) => String(x.d) === String(d)); return { viec: o(V?.viec), bo: o(V?.bo), khop: o(V?.khop) }; };

// ---- việc máy của cả tháng cho trang ngày (phần việc 4, 19/12): như napTuan (hrm_may.js) nhưng tính thẳng từ số liệu trang đang có — mỗi thứ Hai chạm tháng
// một lượt viecTuan, chỉ giữ ngày của tháng; mỗi việc kèm số HRM "trước" (anhHrm); tháng đã Chốt tháng → việc chuyển sang bỏ qua (máy không sửa).
// tcNgay = các ngày được lập phiếu tiền ăn thông ca (phần việc 7 dùng; viecTuan chưa đọc thì bỏ qua).
const c7 = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const thuHai = (d) => c7(d, -((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7));
export function viecThang({ P = null, T = null, hrmLe = [], L = null, B = null, month, daChot = false, tcNgay = null } = {}) {
  const o = { viec: [], bo: [], khop: [] };
  if (!B || !L || !/^\d{4}-(0[1-9]|1[0-2])$/.test(String(month || ''))) return o;
  const [y, m] = month.split('-').map(Number), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), cua = (x) => String(x.d).slice(0, 7) === month;
  const tus = [...new Set(Array.from({ length: n }, (_, i) => thuHai(`${month}-${String(i + 1).padStart(2, '0')}`)))];
  for (const tu of tus) {
    const r = viecTuan({ P, T, hrmLe, L, B, tu, tcNgay }), viec = r.viec.filter(cua).map((v) => ({ ...v, truoc: anhHrm(L.ngayTien, v) }));
    if (daChot) o.bo.push(...viec.map(({ k, nguon, e, ma, ten, d, ca, cs }) => ({ k: String(k).replace(/^bu:/, 'tru:'), nguon, e, ma, ten, d, ca, cs, vi: `Tháng ${month.slice(5)}/${month.slice(0, 4)} đã Chốt tháng — máy không sửa` })));
    else o.viec.push(...viec);
    o.bo.push(...r.bo.filter(cua).map((b) => (laKieuB(b) ? { ...b, truoc: anhHrm(L.ngayTien, b) } : b))); o.khop.push(...r.khop.filter(cua));   // kiểu B: số HRM trước cho việc Máy gỡ lịch
  }
  return o;
}

// ---- tiền ăn thông ca tách khỏi cộng (mục 7.4 bản thiết kế): w = phiếu thông ca web · h = phiếu thông ca trên HRM đã khớp web · pc = phụ cấp ca HRM tự cộng
// soWeb / soHrm: số từng cột của một dòng (cộng không gồm tiền ăn thông ca) — trang ngày dùng cho chi tiết khi bấm dòng (phần việc 4)
const tachTc = (r) => ({
  w: (r.items || []).filter((i) => i.loai === 'tc').reduce((a, i) => a + num(i.tien), 0),
  h: (r.hrm?.phieuDs || []).filter((p) => !p.tru && /thông ca/.test(p.khop || '')).reduce((a, p) => a + num(p.tien), 0),
  pc: num(r.hrm?.pc),
});
// khoản ngoài ca (phiếu nhập tay tay_c / tay_t — R1: mọi khoản là khoản ngoài ca, so ở Cuối tháng bước 7, phần việc 11): phần khoản của một dòng.
//   w = khoản web gắn vào dòng · h = phiếu HRM của dòng đã khớp khoản nhập tay (phần 5 của bangLuongNgay ghi "khớp phiếu cộng / trừ nhập tay của web").
//   Số lúc chốt và phép so sau chốt bỏ phần này: máy đẩy khoản lên HRM lúc nào cũng được (không khoá theo ngày) mà ngày đã chốt không đỏ giả.
export const KHOAN_HRM = /^khớp phiếu (cộng|trừ) nhập tay/;
export const khoanDong = (r) => {
  const w = { cong: 0, tru: 0 }, h = { cong: 0, tru: 0, nc: 0, nt: 0 };
  for (const i of r?.items || []) { if (i.loai === 'tay_c') w.cong += num(i.tien); else if (i.loai === 'tay_t') w.tru += num(i.tien); }
  for (const p of r?.hrm?.phieuDs || []) if (KHOAN_HRM.test(p.khop || '')) { if (p.tru) { h.tru += num(p.tien); h.nt += 1; } else { h.cong += num(p.tien); h.nc += 1; } }
  return { w, h };
};
// trừ âm tiền (thiếu tiền đối soát ca — tệp 334: không khoá theo ngày, ghi / lên HRM sau Chốt ngày được): như khoản, số lúc chốt và phép so sau chốt bỏ phần này
const AM_HRM = /^khớp trừ âm tiền/;
const amDong = (r) => ({ w: (r?.items || []).filter((i) => i.loai === 'am').reduce((a, i) => a + num(i.tien), 0),
  h: (r?.hrm?.phieuDs || []).filter((p) => p.tru && AM_HRM.test(p.khop || '')).reduce((a, p) => a + num(p.tien), 0) });
export const soWeb = (r) => { const t = tachTc(r), w = r.web; return { gio: r.kieu === 'lam' ? num(w?.gio) : 0, luong: w ? w.luong ?? null : null, cong: num(w?.cong) - t.w, tru: num(w?.tru), phat: num(w?.phat), tc: t.w }; };
export const soHrm = (r) => { const t = tachTc(r), h = r.hrm;
  return { gio: num(h?.gio), luong: h ? h.luong ?? null : null, cong: num(h?.cong) - t.h, tru: num(h?.tru), phat: num(h?.phat), tc: t.h + t.pc, vao: h?.vao || '', ra: h?.ra || '', tu: num(h?.tu) }; };

// Lương web / HRM thực nhận / chênh của một dòng = lương theo giờ + cộng − trừ − phạt, KHÔNG tính tiền ăn thông ca ở cả hai bên
// (bên web bỏ phiếu thông ca khỏi cộng, bên HRM bỏ phụ cấp ca và phiếu thông ca). Chỉ đổi cách chia cột để so, không đổi tiền lương.
export function tienDong(r) {
  const t = tachTc(r);
  const web = !r.web ? 0 : r.kieu === 'lam' && r.web.luong == null ? null : num(r.web.luong) + num(r.web.cong) - t.w - num(r.web.tru) - num(r.web.phat);
  const hrm = r.tienMat ? (r.tienMat.luong == null ? null : num(r.tienMat.luong))   // ca trả ngoài: phía HRM là tiền mặt đã trả (như bảng ngày bây giờ)
    : r.hrm ? num(r.hrm.luong) + num(r.hrm.cong) - t.h - num(r.hrm.tru) - num(r.hrm.phat)
    : ['chua', 'chung'].includes(r.hrmVi) ? null : 0;   // chưa có file HRM · ca dùng chung dòng HRM của ca chính (ca FULL TIME nhiều giờ hơn): không có số HRM riêng
  return { web, hrm, chenh: web == null || hrm == null ? null : hrm - web };
}

// Tiền ăn thông ca của một dòng (cột riêng): khác cơ sở → phiếu cộng web lập (12.500 / 20.000 mỗi ca); làm ≥ 2 ca cùng cơ sở, đủ TC_GIO giờ trong ngày →
// HRM tự cộng 25.000, ghi ở dòng ca cuối của cơ sở đó. hrmKhac = số HRM đang ghi khi khác số web tính (chỉ để xem). Lela Box không tính.
export function tienTc(r, rowsNgay = []) {
  const khong = { tien: 0, nguon: '', hrmKhac: null }, t = tachTc(r);
  if (r.cs === 'LLB') return khong;
  const lam = (x) => x.kieu === 'lam' && x.cs !== 'LLB' && Number(x.e) > 0 && Number(x.e) === Number(r.e) && x.d === r.d;
  const cung = (rowsNgay || []).filter((x) => lam(x) && x.cs === r.cs), gioNgay = (rowsNgay || []).filter(lam).reduce((a, x) => a + num(x.web?.gio), 0);
  if (r.kieu === 'lam' && cung.length >= 2 && gioNgay >= TC_GIO) {
    const cuoi = [...cung].sort((a, b) => CA.indexOf(a.ca) - CA.indexOf(b.ca)).pop();
    if (cuoi !== r) return khong;
    const pc = cung.reduce((a, x) => a + num(x.hrm?.pc), 0);
    return { tien: TC_CUNG, nguon: 'hrm', hrmKhac: pc !== TC_CUNG ? pc : null };
  }
  if (t.w > 0) return { tien: t.w, nguon: 'phieu', hrmKhac: t.h && t.h !== t.w ? t.h : null };
  if (t.pc > 0) return { tien: 0, nguon: 'hrm', hrmKhac: t.pc };
  return khong;
}

// Ghi chú dưới tên (giữ nguyên chữ r.ghi của bangLuongNgay): đổi ca ghi "Nghỉ: Đổi ca"; trừ x2 ghi "trừ x2 lương …đ".
// Chữ đỏ (anh 18/12, điểm 15): bị phạt bỏ ca, hoặc nghỉ nhờ quản lý tìm có trừ lương — chỉ để dễ thấy, không chặn chốt.
export function ghiChu(r) {
  let ds = [...(r.ghi || [])];
  if (r.ly === 'doi_ca') ds = ds.map((t) => String(t).replace(/^Nghỉ: [^·]*?(?= · |$)/, 'Nghỉ: Đổi ca'));
  ds = ds.map((t) => String(t).replace(/^Trừ bằng tiền phiếu x2 của .+? = ([\d.]+)đ$/, 'trừ x2 lương $1đ'));
  const phat = (r.items || []).some((i) => i.loai === 'phat' && num(i.tien) > 0) || num(r.nghiPhat) > 0;
  const tru = r.ly === 'nho_ql' && (r.items || []).some((i) => i.loai === 'tru' && num(i.tien) > 0);
  return { chu: ds.join(' · '), do: phat || tru };
}

// ---- chữ lệch của bangLuongNgay → loại chỗ bất thường
const CHU = [
  ['tm_tien', /^Ca trả ngoài chưa ghi tiền|^Phiếu chi đã ghép/],
  ['ma', /^Mã này chỉ có trên HRM/],
  ['khongca', /^HRM có công, web không ghi đi làm/],
  ['khac_cs', /^HRM chấm công ở |^HRM đang để ca này ở /],
  ['khac_ca', /^HRM ghi "/],
  ['thieu_ra', /^Thiếu check (out|in)/],
  ['thieu_cc', /^Thiếu chấm công|^HRM đang tự phạt /],
  ['gio', /^Giờ tính lương lệch|^Lương lệch/],
  ['them', /^HRM chưa có ca này/],
  ['tm_cong', /^Ca trả ngoài mà HRM cũng có công/],
  ['nghi_cong', /^Web ghi nghỉ mà HRM vẫn có công/],
  ['chua_duyet', /chưa duyệt \(Duyệt theo buổi\)/],
  ['phat2', /^HRM phạt hai lần/],
  ['phat_lech', /^Phạt lệch:/],
  ['phat_khac', /^HRM đang phạt .*ở một ca khác/],
  ['phat_tu', /^HRM tự phạt /],
  ['ft_sai', /^HRM để loại "(Toàn|Bán) thời gian"/],
];
const loaiChu = (t) => (CHU.find(([, re]) => re.test(String(t))) || ['la'])[0];
const PHAT = ['phat2', 'phat_lech', 'phat_khac', 'phat_tu'];
const nut = (k, chu, cach, link) => ({ k, chu, cach, ...(link ? { link } : {}) });
// chữ ô tích việc máy (nhỏ = phần sau dấu "+" khi hai việc đi chung một ô)
const tenTich = (v, nho = false) => { const m = (s) => (nho ? s : `Máy ${s}`), ca = hangCa(v.ca)?.ten || `ca ${v.ca || ''}`;
  if (v.loai === 'gio' || v.nguon === 'quen') return m(`bù giờ ${v.gio?.ben === 'vao' ? 'vào' : 'ra'} ${v.gio?.gio || ''} · giữ phạt ${vnd(v.tien)}đ`);
  if (/^gq:/.test(v.k)) return m(`gỡ mọi lịch ở ${v.cs}`);
  if (/^go:/.test(v.k)) return m(`gỡ lịch ${ca}`);
  if (v.loai === 'lich' || v.nguon === 'phat') return m(`thêm lịch ${ca} · HRM phạt ${vnd(PHAT_HRM_CA)}đ`);
  if (v.nguon === 'tc') return m(`lập phiếu thông ca ${vnd(v.tien)}đ`);
  return m(`lập phiếu ${v.loai === 'tru' ? 'trừ' : 'cộng'} ${vnd(v.tien)}đ`); };
// số ca thử việc đã tích trong tháng của người e (khoá blt còn hiệu lực, cả ca chỉ có trên HRM) + tháng khác
const demThu = (duyet, e, d, khac) => { const p = `blt:${Number(e) || 0}:${ngay8(d).slice(0, 6)}`; let n = num(khac?.[Number(e) || 0]); for (const k of duyet) if (String(k).startsWith(p)) n += 1; return n; };
const khoaCuaItem = (k) => String(k ?? '').replace(/^lich:/, 'phat:');   // việc thêm lịch (bỏ ca) ↔ khoản phạt web cùng dòng nghỉ

// ---- một dòng: chỗ bất thường, nút chọn, ô tích việc máy, số đích
// ctx = { duyet: Set khoá đã bấm, boTich: Set khoá blb, viec / bo / khop: việc máy CỦA DÒNG (viecTuan), d, thuKhac }
// Trả { nhom: 'khop'|'c'|'b'|'a', ly, nut: [{k, chu, cach, link?}], tich: [{k, ks, chu, bat}], chon: {k, chu}|null, cach, dich, cho: [chỗ B], con: số chỗ B chưa chọn,
//        goi: việc máy do anh chọn (Máy gỡ lịch kiểu B — viecKieuB · Máy bù cả ca — viecBuCa), mk: 'Máy không bù: <lý do>' (bù cả ca không được) | '',
//        goiY: 'Người mới — ngày thử việc thứ n/2 …' (ctx.moi, 23/12) | '' }
//   nut có link: 'bu' (hàm Bù vào web) · 'ghep' (Ghép mã) · 'tm' (sang Trả lương tiền mặt) — không phải khoá app_bc_hrm_xong.
export function xuLy(r, ctx = {}) {
  const duyet = ctx.duyet || new Set(), boTich = ctx.boTich || new Set(), viec = ctx.viec || [], bo = ctx.bo || [], khop = ctx.khop || [], d = r.d || ctx.d;
  const H = soHrm(r), Wv = soWeb(r);
  // A. việc máy → ô tích; phiếu trừ + gỡ lịch của cùng dòng nghỉ nhờ quản lý tìm đi chung một ô (banViec), phiếu trừ đứng trước
  const tich = [], daTich = new Set();
  for (const v of viec) { if (daTich.has(v.k)) continue;
    const ban = banViec(v.k), p = ban ? viec.find((x) => x.k === ban) : null, cap = p ? [v, p].sort((a) => (/^tru:/.test(a.k) ? -1 : 1)) : [v];
    cap.forEach((x) => daTich.add(x.k));
    // việc Chủ đã Hoàn lại, số không đổi (rà soát cuối I3): máy không làm lại (soVoiSo) → ô tắt, ghi rõ, không vào đích / gói chốt
    const hoan = cap.every((x) => (ctx.hoan || []).some((s) => laHoan(s) && s.k === x.k && cungViec(x, { ...s, d: s.ngay ?? s.d })));
    const chu = cap.length > 1 ? `${tenTich(cap[0])} + ${tenTich(cap[1], true)}` : tenTich(v);
    tich.push({ k: cap[0].k, ks: cap.map((x) => x.k), chu: hoan ? `${chu} — đã Hoàn lại, máy không làm lại` : chu, bat: !hoan && !boTich.has(khoaBoTich(d, cap[0].k)), ...(hoan ? { hoan: true } : {}) }); }
  const coGio = viec.some((v) => v.loai === 'gio' || v.nguon === 'quen'), coGo = viec.some((v) => /^g[oq]:/.test(v.k));
  const jobK = new Set(viec.map((v) => v.k)), khopK = new Set(khop.map((v) => v.k)), boK = new Set(bo.map((v) => v.k));
  // B. chỗ cần chọn
  const cho = [], dung = new Set();
  const cachCu = r.chot?.duyet ? (r.chot.theo === 'hrm' ? nut(r.chot.kh, 'Theo HRM (Duyệt)', 'duyet') : nut(r.chot.k, 'Anh tự sửa trên HRM', 'tu_sua')) : null;   // khoá Chốt cũ (blh / blc)
  const kq = (nuts, dac = null) => dac || cachCu || nuts.find((b) => b && b.k && duyet.has(b.k)) || null;
  const them = (loai, ly, nuts, dac = null, o = {}) => { const ds = nuts.filter(Boolean); cho.push({ loai, ly, nut: ds, xong: loai === 'tm_tien' ? null : kq(ds, dac), ...o }); };
  const tsua = (l, chu = 'Anh tự sửa trên HRM') => nut(khoaTuSua(r, l), chu, 'tu_sua');
  let cTxt = '', boB = null, mk = '';
  const xem = r.nhan?.includes('xem') || r.nhan?.includes('kdb') || r.cs === 'LLB' || ['box', 'chua'].includes(r.hrmVi);
  if (!xem) {
    const loai = new Map();
    for (const t of r.chot?.duyet ? r.lechC || [] : r.lech || []) { let l = loaiChu(t); if (l === 'khongca' && !(Number(r.e) > 0)) l = 'ma'; (loai.get(l) || loai.set(l, []).get(l)).push(t); }
    const co = (l) => loai.has(l);
    const lam = r.kieu === 'lam', hc = lam && r.hrm && !r.hrm.khongCa ? chuThieu(r.hrm, true) : '';
    boB = bo.find(laKieuB) || null;   // kiểu B máy gỡ được (tròn ca, HRM không chấm công ở quán đó) → mời "Máy gỡ lịch"
    // bù cả ca (anh Tiến chốt 22/12/2026): HRM có lịch không chấm công, tự phạt → hai nút đầu nhóm "HRM không có ca" + "Thiếu chấm công" (chung khoá — chọn một lần xong cả hai);
    // máy không bù được → lý do xám (mk), nút cũ giữ nguyên. Bấm cả hai khoá (hai máy cùng lúc) → theo nút có phạt.
    const boCa = bo.find(laBuCa) || null, lyCa = boCa ? null : bo.find((b) => b.nguon === 'ca') || null;
    const nCa = boCa ? [nut(khoaBuCa(r, false), 'Máy bù cả ca · không phạt', 'bu_ca'), nut(khoaBuCa(r, true), `Máy bù cả ca · phạt quên ${vnd(PHAT_BU_CA)}đ`, 'bu_ca_p')] : [];
    const caP = boCa && duyet.has(nCa[1].k) ? nCa[1] : null;
    if (co('tm_tien')) them('tm_tien', 'trả ngoài chưa ghi tiền', [nut('', 'Ghép phiếu chi / ghi tiền', '', 'tm')]);
    if (co('ma')) them('ma', 'mã chỉ có trên HRM', [nut('', 'Ghép mã', 'ghep', 'ghep'), tsua('ma', 'HRM sai — anh tự sửa trên HRM')]);
    if (co('khongca')) { const kt = khoaThu(r.e, r.d, 900 + viTri(r)), duThu = duyet.has(kt) || demThu(duyet, r.e, r.d, ctx.thuKhac) < THU_TOI_DA;
      them('khongca', 'không có ca trên web', [r.buK ? nut(r.buK, 'Bù vào web', 'bu', 'bu') : null, duThu ? nut(kt, 'Thử việc, không lương', 'thu') : null, tsua('khongca', 'HRM sai — anh tự sửa trên HRM')]); }
    // thiếu chấm công: HRM có lịch không chấm công (tự phạt) — cùng dòng có câu "HRM không có ca" thì GỘP vào câu đó (anh Tiến 22/12/2026: câu
    // "Thiếu chấm công" chỉ có một nút "Anh tự sửa trên HRM" nên luôn phải bấm thêm — thừa): chọn Thử việc / Nghỉ việc / Anh tự thêm là xong dòng, bỏ phạt HRM
    const tcc = co('thieu_cc') || hc === 'Thiếu chấm công' || (lam && r.hrm?.khongCa && num(r.hrm.tu) > 0);
    if (r.thu || (r.nv && r.nv.chu)) {   // web có ca mà HRM không có (đã tích Thử việc / Nghỉ việc thì bangLuongNgay bỏ chữ lệch — vẫn hiện ✓)
      // người mới (anh Tiến 23/12/2026): 2 ngày đi làm đầu tiên là thử việc không lương — chỉ ĐÁNH DẤU + làm nổi nút Thử việc, anh vẫn bấm (ctx.moi = app_bln_nguoi_moi)
      const thuN = r.thu && Array.isArray(ctx.moi?.[r.e]) ? ctx.moi[r.e].slice(0, 2).indexOf(d) + 1 : 0;
      const nThu = r.thu ? { ...nut(r.thu.k, 'Thử việc, không lương', 'thu'), ...(thuN ? { goiY: true } : {}) } : null, nNv = r.nv ? nut(r.nv.k, 'Nghỉ việc, không lương', 'nghi_viec') : null;
      const duThu = r.thu && (r.thu.duyet || duyet.has(r.thu.k) || (!r.thu.het && demThu(duyet, r.e, r.d, ctx.thuKhac) < THU_TOI_DA));
      const goiY = thuN ? `Người mới — ngày thử việc thứ ${thuN}/2${duThu ? ' (2 ngày đầu không lương)' : ', nhưng đã tích đủ 2 lần Thử việc trong tháng'}` : '';
      them('them', tcc ? 'HRM không có ca · Thiếu chấm công' : 'HRM không có ca', [...nCa, duThu ? nThu : null, nNv, tsua('them', 'Anh tự thêm trên HRM')], r.thu?.duyet ? nThu : r.nv?.duyet ? nNv : caP,
        { ...(tcc ? { tcc: true } : {}), ...(goiY ? { goiY } : {}) }); }
    const thieuRa = /^Thiếu check/.test(hc) || co('thieu_ra');
    if ((r.gio || co('gio')) && !coGio && !thieuRa) {
      const big = Number(String(r.gio?.k ?? '').split(':').pop()) || 0, gh = Math.floor(big / 10000) / 100, gw = (big % 10000) / 100, dg = Math.abs(gh - gw);
      if (dg >= GIO_HOI - 1e-9) { const ns = [nut(r.gio.k, 'Theo HRM (Duyệt)', 'duyet'), tsua('gio')]; them('gio', `lệch ${lau(dg)}`, ns, r.gio.duyet || duyet.has(r.gio.k) ? ns[0] : null); }
      else cTxt = `Theo HRM · web ghi ${h2(gw)} giờ`; }
    for (const l of ['khac_cs', 'khac_ca']) if (co(l)) them(l, l === 'khac_cs' ? 'khác cơ sở' : 'khác ca', [nut(khoaChotHrm(r), 'Theo HRM (Duyệt)', 'duyet'), tsua('gio')]);
    if (thieuRa && !coGio && !bo.some((b) => b.nguon === 'quen')) them('thieu_ra', hc || 'Thiếu check out', [tsua('thieu')]);   // có việc bù giờ → máy lo · máy bỏ qua → chỗ "máy bỏ qua" ở dưới
    if ((tcc || boCa) && !cho.some((c) => c.loai === 'them')) them('thieu_cc', 'Thiếu chấm công', [...nCa, tsua('thieu')], caP);
    if (boCa) dung.add(boCa);
    if (lyCa && cho.some((c) => c.loai === 'them' || c.loai === 'thieu_cc')) { dung.add(lyCa); mk = `Máy không bù: ${lyCa.vi}`; }
    if (co('tm_cong')) them('tm_cong', 'trả hai lần', [nut(khoaTuSua(r, 'tm'), 'HRM sai — anh tự xoá công trên HRM', 'tu_sua'), nut(khoaKhongTm(r), 'Không phải trả ngoài', 'khong_tm')]);
    if (co('ft_sai')) them('ft_sai', 'HRM để nhầm loại lương', [tsua('ft', 'HRM sai — anh tự sửa trên HRM')]);
    if (co('nghi_cong')) them('nghi_cong', 'nghỉ mà HRM có công', [tsua('khongca', 'HRM sai — anh tự sửa trên HRM')]);
    // phạt HRM: phạt hai lần · phạt lệch · HRM tự phạt mà web không phạt (có việc gỡ lịch thì máy lo)
    const giu = nut(khoaGiuPhat(r), 'Giữ phạt HRM', 'giu_phat');
    if (co('phat2')) them('phat2', 'HRM phạt hai lần', [tsua('phieu', 'HRM sai — anh tự xoá trên HRM')]);
    if (co('phat_lech')) them('phat_lech', 'phạt lệch', [giu, tsua('phieu')]);
    if ((co('phat_tu') || co('phat_khac')) && !coGo) them(co('phat_tu') ? 'phat_tu' : 'phat_khac', 'HRM phạt', boB ? [giu, nut(khoaGoLich(r), 'Máy gỡ lịch', 'go_lich')] : [giu, tsua('phieu')]);
    if (PHAT.some(co)) bo.filter((b) => /^(g[oq]|lich):/.test(b.k)).forEach((b) => dung.add(b));
    if (co('khongca') || co('ma') || boB) bo.filter((b) => b.nguon === 'gq').forEach((b) => dung.add(b));
    // phiếu có trên HRM mà web không lập
    (r.hrm?.phieuDs || []).forEach((p, i) => { if (!p.khop) them('phieu_hrm', `phiếu ${p.tru ? 'trừ' : 'cộng'} HRM ${vnd(p.tien)}đ web không có`,
      [nut(khoaPhieuGiu(r, p.i ?? i), 'Phiếu đúng — giữ', 'phieu_giu'), tsua('phieu', 'HRM sai — anh tự xoá trên HRM')], null, { i, p }); });
    // phiếu web chưa có trên HRM: có việc máy (A) / HRM đã có (khop) thì thôi; còn lại là việc máy bỏ qua. Khoản âm tiền / nhập tay: để Cuối tháng.
    const sot = [];
    (r.chot?.duyet ? [] : r.lechP || []).forEach((t, i) => { const k = r.lechPK?.[i], it = (r.items || []).find((x) => x.k === k);
      if (it && ['am', 'tay_c', 'tay_t'].includes(it.loai)) return;
      const jk = it?.loai === 'phat' ? String(k).replace(/^phat:/, 'lich:') : k;
      if (jk && (jobK.has(jk) || khopK.has(jk) || boK.has(jk))) return;   // việc máy bỏ qua đã có ở danh sách bỏ qua (boDs) — không tính hai lần
      sot.push({ t, it }); });
    const con = bo.filter((b) => !dung.has(b) && b !== boB);
    if (con.length || sot.length) them('bo', 'máy bỏ qua', [tsua('bo', 'Anh tự làm trên HRM')], null, { boDs: con, sot });
    for (const t of loai.get('la') || []) them('la', t, [tsua('bo')]);   // chữ lệch lạ: vẫn bắt chọn, không bỏ sót
  }
  if (r.daBu) { const b = nut(r.daBu, 'Bù vào web', 'bu', 'bu'); cho.push({ loai: 'bu', ly: 'không có ca trên web', nut: [b], xong: b }); }
  // tổng hợp
  const conN = cho.filter((c) => !c.xong).length, daChon = cho.filter((c) => c.xong), nutCon = [];
  for (const c of cho) if (!c.xong) for (const b of c.nut) if (!nutCon.some((x) => x.k === b.k && x.chu === b.chu)) nutCon.push(b);
  const tuBo = (c) => c.tcc && ['thu', 'nghi_viec'].includes(c.xong.cach);   // câu gộp, chọn không lương: HRM vẫn tự phạt — anh tự bỏ phạt trên HRM
  const chon = cho.length && !conN ? { k: daChon[0].xong.k, chu: [...new Set(daChon.map((c) => `✓ ${c.xong.chu}${tuBo(c) && H.tu > 0 ? ` · anh tự bỏ phạt ${vnd(H.tu)}đ trên HRM` : ''}`))].join(' · ') } : null;
  const nhom = cho.length ? 'b' : tich.length ? 'a' : cTxt ? 'c' : 'khop';
  const lyXem = r.nhan?.includes('xem') ? 'Chấm trên HRM — chỉ xem' : r.nhan?.includes('kdb') ? 'Việc kế toán — không so' : r.cs === 'LLB' || r.hrmVi === 'box' ? 'Lela Box — chỉ xem'
    : r.hrmVi === 'chua' ? 'Chưa có file HRM' : r.hrmVi === 'tm' ? 'Trả ngoài' : r.hrmVi === 'ngoai' ? 'Không có trong file HRM' : '';
  const ly = conN ? cho.filter((c) => !c.xong).map((c) => c.ly).join(' · ') : chon ? chon.chu : nhom === 'a' ? tich.map((t) => t.chu).join(' · ') : cTxt || lyXem || '✓ Khớp';
  // cách của dòng (lưu vào số lúc chốt): có chỗ nào "anh tự sửa trên HRM" thì là tu_sua — sau chốt dòng còn lệch là "chờ anh sửa", không đỏ
  const cach = conN ? '' : chon ? (daChon.some((c) => c.xong.cach === 'tu_sua' || tuBo(c)) ? 'tu_sua' : daChon[0].xong.cach) : tich.length ? 'may' : cTxt ? 'tu_hrm' : 'khop';
  // số đích: HRM là lương chuẩn; việc máy đang tích và cách anh đã chọn đổi đúng phần đó
  const dich = { gio: H.gio, cong: H.cong, tru: H.tru, phat: H.phat, tc: H.tc };
  const congItem = (it, tien) => { if (!it) return; const x = num(tien ?? it.tien); if (it.cot === 'cong') { if (it.loai === 'tc') dich.tc += x; else dich.cong += x; } else if (it.cot === 'tru') dich.tru += x; else if (it.cot === 'phat') dich.phat += x; };
  for (const t of tich) if (t.bat) for (const k of t.ks) { const v = viec.find((x) => x.k === k); if (!v) continue;
    if (v.loai === 'gio' || v.nguon === 'quen') dich.gio = Wv.gio;
    else if (/^g[oq]:/.test(v.k)) dich.phat = Math.max(0, dich.phat - num(v.tien));
    else if (v.loai === 'lich' || v.nguon === 'phat') dich.phat += PHAT_HRM_CA;
    else if (v.nguon === 'tc') dich.tc += num(v.tien);
    else if (v.loai === 'tru') dich.tru += num(v.tien);
    else dich.cong += num(v.tien); }
  const boTu = () => { dich.phat = Math.max(0, dich.phat - H.tu); };
  // đã chọn Thử việc / Nghỉ việc (không lương, không cần có trên HRM): "anh tự sửa" chỗ Thiếu chấm công chỉ bỏ phạt, không thêm giờ
  const khongLuong = daChon.some((c) => c.loai === 'them' && ['thu', 'nghi_viec'].includes(c.xong.cach));
  for (const c of daChon) { const cc = c.xong.cach;
    if (cc === 'bu' || cc === 'bu_ca' || cc === 'bu_ca_p') dich.gio = Wv.gio;
    else if (cc === 'go_lich') boTu();
    else if (cc === 'tu_sua') {
      if (['gio', 'khac_cs', 'khac_ca', 'thieu_ra', 'them'].includes(c.loai)) dich.gio = Wv.gio;
      else if (c.loai === 'thieu_cc') { if (!khongLuong) dich.gio = Wv.gio; boTu(); }
      else if (['khongca', 'ma', 'nghi_cong', 'tm_cong'].includes(c.loai)) dich.gio = 0;
      else if (c.loai === 'phat_lech') { boTu(); dich.phat += Wv.phat; }
      else if (PHAT.includes(c.loai)) boTu();
      else if (c.loai === 'phieu_hrm') { if (c.p.tru) dich.tru -= num(c.p.tien); else dich.cong -= num(c.p.tien); }
      else if (c.loai === 'bo') { for (const b of c.boDs) { if (b.nguon === 'quen') dich.gio = Wv.gio; else congItem((r.items || []).find((x) => x.k === khoaCuaItem(b.k))); }
        for (const s of c.sot) congItem(s.it); } }
    if (c.tcc && ['thu', 'nghi_viec', 'tu_sua'].includes(cc)) boTu(); }
  // bù cả ca: phạt HRM tự phạt (H.tu) nằm ở MỘT dòng của người · ngày · quán (dòng mang phạt) — mỗi ca của người đó ở quán đó anh chọn Máy bù cả ca bỏ 200.000đ ở dòng mang phạt;
  // chọn có phạt → dòng đó thêm phạt quên 40.000đ (HRM ghi ở ca máy bù)
  const chonCa = (x) => x.kieu === 'lam' && (duyet.has(khoaBuCa(x, false)) || duyet.has(khoaBuCa(x, true)));
  // tiền phạt đã chia theo ca (r.hrm.tuCa — 29/12): mỗi dòng mang phạt của chính ca đó → chỉ bỏ khi chính dòng này chọn Máy bù cả ca
  if (H.tu > 0) { const n = r.hrm?.tuCa ? (chonCa(r) ? 1 : 0) : (ctx.rows || [r]).filter((x) => Number(x.e) === Number(r.e) && x.cs === r.cs && (x.d || d) === d && chonCa(x)).length;
    if (n) dich.phat = Math.max(0, dich.phat - Math.min(H.tu, n * PHAT_HRM_CA)); }
  const caCach = daChon.some((c) => c.xong.cach === 'bu_ca_p') ? 'bu_ca_p' : daChon.some((c) => c.xong.cach === 'bu_ca') ? 'bu_ca' : '';
  if (caCach === 'bu_ca_p') dich.phat += PHAT_BU_CA;
  // việc do anh chọn (phần việc 7): "Máy gỡ lịch" của kiểu B → việc gỡ mọi lịch gửi máy lúc Chốt ngày · "Máy bù cả ca" → việc bù cả ca (22/12)
  const goi = [...(boB && daChon.some((c) => c.xong.cach === 'go_lich') ? [viecKieuB({ ...boB, d: boB.d || d })] : []),
    ...(caCach ? [viecBuCa({ ...bo.find(laBuCa), d: bo.find(laBuCa).d || d }, caCach === 'bu_ca_p')] : [])];
  const goiY = cho.find((c) => !c.xong && c.goiY)?.goiY || '';   // người mới — ngày thử việc (chữ gợi ý dưới câu cần chọn)
  return { nhom, ly, nut: nutCon, tich, chon, cach, dich, cho, con: conN, goi, mk, goiY };
}

// ---- gắn việc máy vào dòng (như ganViec của bln_may.js): cùng người · ca · cơ sở, không có thì cùng người · cơ sở; không có dòng nào → dòng khoản tối giản
function ganNgay(rows, V = {}) {
  const theo = new Map(), le = [], R = rows || [];
  const o = (r) => theo.get(r) || theo.set(r, { viec: [], bo: [], khop: [] }).get(r);
  for (const [loai, ds] of [['viec', V.viec], ['bo', V.bo], ['khop', V.khop]]) for (const v of ds || []) {
    const e = Number(v.e) || 0, ca = v.ca || '', cung = (z) => Number(z.e) === e && z.cs === v.cs;
    const r = R.find((z) => cung(z) && (z.ca || '') === ca) || R.find(cung) || le.find((z) => cung(z) && (z.ca || '') === ca);
    if (r) { o(r)[loai].push(v); continue; }
    if (!(e > 0)) continue;
    const z = { e, code: v.ma || '', name: v.ten || '', d: v.d, cs: v.cs, ca, kieu: 'khoan', r: null, nhan: [], hrmVi: '', lech: [], lechP: [], ghi: [], items: [], web: null, hrm: null, tt: 'khop', le: true };
    le.push(z); o(z)[loai].push(v); }
  return { theo, le };
}
function xuNgay(rows, ctx = {}) {
  const V = ctx.V || { viec: ctx.viec || [], bo: ctx.bo || [], khop: ctx.khop || [] }, G = ganNgay(rows, V), all = [...(rows || []), ...G.le], rong = { viec: [], bo: [], khop: [] };
  const hoan = V.hoan || ctx.hoan || [];   // dòng sổ máy của ngày (trang: HS.so) — để biết việc Chủ đã Hoàn lại
  return all.map((r) => ({ r, x: xuLy(r, { ...ctx, ...(G.theo.get(r) || rong), rows: all, hoan }) }));
}
// Định biên của ca × cơ sở — chuyển nguyên phép tính `db` của trang (pages/bang_luong_ngay.js): người có chấm công vào trên HRM + trả ngoài + thử việc +
// nghỉ việc đã tích + ca đã Chốt chờ file; can = Map('ngày|ca|cơ sở' → định biên của app_cv_thang), dem = kết quả bangLuongNgay. Thêm xl = nút "Đồng ý thừa / thiếu".
const dbCua = (ctx, d) => { const B = ctx.dem, CAN = ctx.can, duyet = ctx.duyet || new Set();
  return (ca, cs) => { const k = `${d}|${ca}|${cs}`; if (!B?.coL) return null;
    const hrm = B.hrmCo?.[k] || 0, tm = B.tmCo?.[k] || 0, tv = B.tvCo?.[k] || 0, nv = B.nvCo?.[k] || 0, ch = B.chCo?.[k] || 0, have = hrm + tm + tv + nv + ch;
    if (!CAN?.has(k)) return { need: null, hrm, tm, tv, nv, ch, have, diff: 0, st: 'khong', k: '', ok: false, xl: null };
    const need = CAN.get(k), diff = have - need, kt = khoaThua(d, ca, cs, diff), st = diff < 0 ? 'thieu' : diff > 0 ? 'thua' : 'du', ok = diff !== 0 && duyet.has(kt), c = st === 'thua' ? 'Đồng ý thừa' : 'Đồng ý thiếu';
    return { need, hrm, tm, tv, nv, ch, have, diff, st, k: kt, ok, xl: st === 'du' ? null : { ly: st === 'thua' ? `thừa ${diff} người` : `thiếu ${-diff} người`, nut: [nut(kt, c, 'thua')], chon: ok ? { k: kt, chu: `✓ ${c}` } : null } }; }; };
const dbXong = (db) => !db || db.st === 'khong' || db.st === 'du' || db.ok;

// ---- gom một ngày: 3 khối ca (Sáng · Chiều · Tối), mỗi khối đủ 4 cơ sở LHP · ĐK · HS · LL (+ cơ sở lạ); cuối là khối Lela Box và khối khoản không theo ca (nếu có dòng).
// [{ ca: 'Sáng'|'Chiều'|'Tối'|'LLB'|'khoan', dau: { nguoi, web, hrm, chenh, chon, may }, cs: [{ cs, rows, xl (xuLy từng dòng, cùng thứ tự), gap, trong, db }] }]
// người lương tháng (nhãn ft): không so tiền → không cộng vào Web / HRM / chênh của khối và cả ngày, ghi riêng ftNguoi / ftHrm (anh Tiến 29/12/2026)
const laFt = (r) => !!r?.nhan?.includes('ft');
export function nhomNgay(rows = [], ctx = {}) {
  const L = xuNgay(rows, ctx), d = ctx.d || rows?.[0]?.d || '', db = dbCua(ctx, d), out = [];
  const khoi = (ca, ds, dsCs, coDb) => {
    const cs = dsCs.map((c) => { const rr = ds.filter(({ r }) => r.cs === c), x = coDb ? db(ca, c) : null;
      return { cs: c, rows: rr.map(({ r }) => r), xl: rr.map(({ x: y }) => y), gap: rr.length > 0 && rr.every(({ x: y }) => y.nhom === 'khop') && dbXong(x), trong: !rr.length, db: x }; });
    let web = 0, hrm = 0, ftHrm = 0; const ftN = new Set();
    for (const { r } of ds) { const t = tienDong(r); if (laFt(r)) { ftHrm += t.hrm ?? 0; ftN.add(Number(r.e) > 0 ? `e${r.e}` : `m${maGon(r.code)}`); continue; } web += t.web ?? 0; hrm += t.hrm ?? 0; }
    const nguoi = new Set(ds.filter(({ r }) => r.kieu === 'lam' || r.kieu === 'hrm').map(({ r }) => (Number(r.e) > 0 ? `e${r.e}` : `m${maGon(r.code)}`))).size;
    const chon = ds.reduce((a, { x }) => a + x.con, 0) + cs.filter((c) => c.db?.xl && !c.db.ok).length, may = ds.reduce((a, { x }) => a + x.tich.filter((t) => t.bat).length + x.goi.length, 0);
    out.push({ ca, dau: { nguoi, web, hrm, chenh: hrm - web, chon, may, ftNguoi: ftN.size, ftHrm }, cs }); };
  const la = (ds) => [...new Set(ds.map(({ r }) => r.cs))].filter((c) => !CS4.includes(c));
  for (const ca of CA) { const ds = L.filter(({ r }) => r.ca === ca && r.cs !== 'LLB'); khoi(ca, ds, [...CS4, ...la(ds)], true); }
  const box = L.filter(({ r }) => r.cs === 'LLB'); if (box.length) khoi('LLB', box, ['LLB'], false);
  const kh = L.filter(({ r }) => !CA.includes(r.ca) && r.cs !== 'LLB'); if (kh.length) khoi('khoan', kh, [...CS4.filter((c) => kh.some(({ r }) => r.cs === c)), ...la(kh)], false);
  return out;
}

// ---- trạng thái một ngày. tt = mục ngày của máy chủ (app__bln_ngay_j: chua_duyet, chot, trang, do_n, may); fileMoi = file HRM đã Tính lại lương sau ngày d.
// Trả { trang: 'cho_duyet'|'can_xu_ly'|'san_sang'|'da_chot'|'khop'|'doi', vi, n: { chon, may, do, dang, loi, qlt, nh } } — qlt = số buổi Quản lý tổng chưa duyệt (anh Tiến 22/12: dải ngày ghi QLT ✓ / QLT còn N)
//   nh = số ca Nghỉ hẳn của ngày Chủ chưa chọn tiền (ctx.nh = phần tử app_cv_nghi_han_ds của ngày — anh Tiến 30/12/2026): còn ca chưa chọn thì ngày Cần xử lý, chưa Sẵn sàng chốt
//   loiCan (rà soát lần 6) = số việc lỗi anh phải làm của ngày đã chốt (loiChot — đếm theo sổ); null = chưa biết → dùng số máy chủ (mọi việc lỗi).
//   Việc lỗi không phải làm gì (n.loiCu) không làm ngày đỏ: máy chủ ghi khớp thì vẫn "Khớp" như trước lần 5.
export function trangNgay({ d, homNay, tt = {}, fileMoi = false, rows = [], ctx = {}, loiCan = null } = {}) {
  const N = nhomNgay(rows, { d, ...ctx }), n = { chon: N.reduce((a, b) => a + b.dau.chon, 0), may: N.reduce((a, b) => a + b.dau.may, 0), do: num(tt?.do_n), dang: 0, loi: 0, qlt: num(tt?.chua_duyet),
    nh: (Array.isArray(ctx?.nh) ? ctx.nh : []).filter((x) => x && !x.nh_chon).length };
  // ngày đã chốt còn việc máy LỖI (rà soát 31/12 lần 5): máy không tự làm lại mà máy chủ vẫn ghi ngày "khớp" khi không còn việc chờ → web ghi "Đã chốt · máy lỗi N"
  //   (không "Khớp"); n.loi = việc lỗi / hoàn lại lỗi, n.dang = việc máy còn chờ (không gồm việc lỗi)
  if (tt?.chot) { const m = tt.may || {}, tat = num(m.loi); n.loi = loiCan == null ? tat : Math.min(tat, num(loiCan)); n.loiCu = tat - n.loi; n.dang = Math.max(0, num(m.tong) - num(m.xong) - tat);
    if (tt.trang === 'doi') return { trang: 'doi', vi: `HRM đổi sau chốt · ${n.do}`, n };
    if (n.loi) return { trang: 'da_chot', vi: `Đã chốt · ${n.dang ? `máy đang sửa ${n.dang} · ` : ''}máy lỗi ${n.loi}`, n };
    if (tt.trang === 'khop') return { trang: 'khop', vi: 'Khớp', n };
    // rà soát lần 7: không còn việc máy chờ (dòng chờ anh tự sửa trên HRM · việc máy đã làm chờ file HRM mới · việc lỗi dòng nay không cần mà HRM vẫn khác số lúc chốt)
    //   → "còn dòng chưa khớp HRM" (lần 6 ghi mỗi "N việc máy lỗi không phải làm lại" — che mất dòng còn lệch; trước nữa "máy đang sửa 0")
    const cu = n.loiCu ? ` · ${n.loiCu} việc máy lỗi không phải làm lại` : '';
    return { trang: 'da_chot', vi: n.dang ? `Đã chốt · máy đang sửa ${n.dang}` : tt.trang === 'dang_sua' ? `Đã chốt · còn dòng chưa khớp HRM${cu}` : `Đã chốt${cu}`, n }; }
  if (String(d) >= String(homNay)) return { trang: 'cho_duyet', vi: 'Ngày chưa qua', n };
  if (num(tt?.chua_duyet) > 0) return { trang: 'cho_duyet', vi: `còn ${num(tt.chua_duyet)} buổi chưa duyệt`, n };
  if (!fileMoi) return { trang: 'cho_duyet', vi: `Chờ file HRM được Tính lại lương sau ngày ${dm(d)}`, n };
  if (n.chon > 0 || n.nh > 0) return { trang: 'can_xu_ly', vi: `Cần xử lý · ${n.chon + n.nh}`, n };
  return { trang: 'san_sang', vi: 'Sẵn sàng chốt', n };
}

// ---- dòng "Cộng cả ngày" (không tính Lela Box): tổng web / HRM, số dòng tự theo HRM (nhóm C), số chỗ chưa chọn, tổng từng cơ sở
//      + (bản vẽ 18/12, làm giống bản vẽ 22/12): theoHrmTien / choTien = phần chênh của dòng tự theo HRM (nhóm C) / dòng còn ở cột Xử lý (cam + tím),
//      nguoi = số người (không tính Lela Box), tcHrm / tcPhieu = tiền ăn thông ca HRM tự cộng / phiếu cộng (riêng, không vào chênh), llb / llbNguoi = Lela Box chỉ xem (HRM)
export function congNgay(rows = [], ctx = {}) {
  const T = nhomNgay(rows, ctx), N = T.filter((b) => b.ca !== 'LLB'), o = { web: 0, hrm: 0, chenh: 0, theoHrm: 0, choXuLy: 0, cs: [], theoHrmTien: 0, choTien: 0, nguoi: 0, tcHrm: 0, tcPhieu: 0, llb: 0, llbNguoi: 0, ftHrm: 0, ftNguoi: 0 }, by = new Map();
  const ng = new Set(), ngL = new Set(), ngF = new Set(), ai = (r) => (Number(r.e) > 0 ? `e${Number(r.e)}` : `m${r.code ?? ''}`);
  for (const b of N) { o.choXuLy += b.dau.chon;
    for (const c of b.cs) c.rows.forEach((r, i) => { const t = tienDong(r), s = by.get(r.cs) || by.set(r.cs, { web: 0, hrm: 0 }).get(r.cs), nh = c.xl[i].nhom, ch = (t.hrm ?? 0) - (t.web ?? 0);
      if (laFt(r)) { o.ftHrm += t.hrm ?? 0; ngF.add(ai(r)); } else { o.web += t.web ?? 0; o.hrm += t.hrm ?? 0; s.web += t.web ?? 0; s.hrm += t.hrm ?? 0; }
      if (laFt(r)) { /* lương tháng: không vào phần chênh */ } else if (nh === 'c') { o.theoHrm += 1; o.theoHrmTien += ch; } else if (nh === 'a' || nh === 'b') o.choTien += ch;
      if (r.kieu !== 'khoan') ng.add(ai(r)); const tc = tienTc(r, rows); if (tc.tien) { if (tc.nguon === 'hrm') o.tcHrm += tc.tien; else o.tcPhieu += tc.tien; } }); }
  for (const b of T.filter((x) => x.ca === 'LLB')) for (const c of b.cs) for (const r of c.rows) { o.llb += tienDong(r).hrm ?? 0; ngL.add(ai(r)); }
  o.nguoi = ng.size; o.llbNguoi = ngL.size; o.ftNguoi = ngF.size;
  o.chenh = o.hrm - o.web;
  for (const c of [...CS4, ...[...by.keys()].filter((k) => !CS4.includes(k))]) { const s = by.get(c) || { web: 0, hrm: 0 }; o.cs.push({ cs: c, web: s.web, hrm: s.hrm, chenh: s.hrm - s.web }); }
  return o;
}

// ---- số lúc chốt (bảng bln_ngay_so, p_so của app_bln_ngay_chot): mỗi dòng của ngày theo thứ tự nhomNgay
//      cộng / trừ của web, HRM và đích KHÔNG gồm khoản ngoài ca (khoanDong — phần việc 11): khoản so ở Cuối tháng bước 7; trừ KHÔNG gồm trừ âm tiền (amDong).
export function soChot(rows = [], ctx = {}) {
  const out = [], dem = new Map();
  for (const b of nhomNgay(rows, ctx)) for (const c of b.cs) c.rows.forEach((r, i) => {
    const x = c.xl[i], g = dongKhoa(r), n = (dem.get(g) || 0) + 1, W = soWeb(r), H = soHrm(r), K = khoanDong(r), A = amDong(r); dem.set(g, n);
    out.push({ dong: n > 1 ? `${g}#${n}` : g, emp: Number(r.e) > 0 ? Number(r.e) : null, ma: String(r.code ?? ''), cs: r.cs || '', ca: r.ca || '', kieu: r.kieu || '',
      web: { gio: W.gio, luong: W.luong, cong: W.cong - K.w.cong, tru: W.tru - K.w.tru - A.w, phat: W.phat, tc: W.tc },
      hrm: { gio: H.gio, luong: H.luong, cong: H.cong - K.h.cong, tru: H.tru - K.h.tru - A.h, phat: H.phat, tc: H.tc, vao: H.vao, ra: H.ra, tu: H.tu },
      dich: { gio: x.dich.gio, cong: x.dich.cong - K.h.cong, tru: x.dich.tru - K.h.tru - A.h, phat: x.dich.phat, tc: x.dich.tc }, cach: x.cach, viec: [...x.tich.filter((t) => t.bat).flatMap((t) => t.ks), ...x.goi.map((v) => v.k)], cho: x.con > 0 }); });
  return out;
}

// ---- gói lệnh Chốt ngày (app_bln_ngay_chot): số lúc chốt mọi dòng · các chỗ đã chọn (+ định biên đã đồng ý) · việc máy đang tích + việc anh chọn (Máy gỡ lịch kiểu B),
//      mỗi việc kèm khoá dòng (dong — lịch sử máy làm gắn đúng dòng), đã so với sổ của ngày (doc = app_bln_ngay_doc: sổ có cột ngay) · id sổ cần huỷ / Hoàn lại · việc bỏ tích.
//      ctx.V = việc máy của ngày (viecNgay của viecThang). Phần việc 7 chuyển từ bln_ngay.js sang đây (hàm thuần, bài thử node).
// rà soát 31/12 lần 5: phần tính việc của goiChot tách riêng (chotTinh) để việc máy lỗi (viecNgayTt, loiNgay) xếp theo đúng các việc Chốt ngày gửi — goiChot không đổi.
function chotTinh({ d, rows = [], ctx = {} }) {
  const c2 = { d, ...ctx }, N = nhomNgay(rows, c2), so = soChot(rows, c2), chon = [], bo = [], dongK = new Map(), goi = [];
  let i = 0;
  for (const b of N) for (const c of b.cs) {
    if (c.db?.xl && c.db.ok) chon.push({ dong: `db|${b.ca}|${c.cs}`, cach: 'thua', chu: c.db.xl.chon?.chu || '' });
    c.rows.forEach((_, j) => { const x = c.xl[j], s = so[i++];
      if (x.cho.length && !x.con) chon.push({ dong: s.dong, cach: x.cach, chu: x.chon?.chu || '' });
      for (const t of x.tich) { if (!t.bat) { if (!t.hoan) bo.push({ dong: s.dong, k: t.k, chu: t.chu }); continue; } for (const k of t.ks) if (!dongK.has(k)) dongK.set(k, s.dong); }
      for (const v of x.goi) if (!dongK.has(v.k) && !goi.some((g) => g.k === v.k)) goi.push({ ...v, dong: s.dong }); }); }
  const V = ctx.V || {}, viec = [...(V.viec || []).filter((v) => dongK.has(v.k)).map((v) => ({ ...v, dong: dongK.get(v.k) })), ...goi];
  return { so, chon, bo, viec, V };
}
export function goiChot({ d, rows = [], ctx = {}, doc = null }) {
  const { so, chon, bo, viec, V } = chotTinh({ d, rows, ctx });
  const { moi, xoa } = soVoiSo(viec, (doc?.may || []).map((s) => ({ ...s, d: s.ngay })), V);
  return { p_ngay: d, p_so: so, p_chon: chon, p_moi: moi, p_xoa: xoa.map((s) => Number(s.id)), p_bo: bo };
}

// ---- việc máy LỖI (rà soát 31/12 lần 5 — dùng chung thẻ Theo loại việc, trang ngày chưa chốt / đã chốt). Máy làm lỗi thì KHÔNG tự làm lại; Chốt ngày để nguyên
//      việc lỗi mà dòng còn cần, và bù giờ / gỡ lịch lỗi (máy giữ — soVoiSo). Mỗi việc lỗi xếp theo việc ngày đó NAY còn muốn (viec của chotTinh: ô tím đang tích +
//      việc anh chọn — khoá việc là duy nhất trong một ngày), để chỉ khuyên / cho bấm Thử lại khi việc đó còn cần và máy chủ cho làm:
//        'thu'    — lỗi: còn cần, cùng số · hoàn lại lỗi: dòng nay không cần việc đó (hoặc cần số khác) → Chủ bấm Thử lại
//        'godo'   — gỡ mọi lịch ở quán: máy đã gỡ một phần rồi lỗi, dòng còn cần gỡ → máy chủ KHÔNG cho Thử lại (tệp 317, GO_DO) → anh gỡ nốt trên HRM
//        'go_lai' — như trên mà dòng nay không còn cho máy gỡ, HRM vẫn phạt ở quán đó (anh chọn Giữ phạt HRM / bỏ tích / máy nay bỏ qua) → giữ phạt thì anh thêm lại
//                   trên HRM các ca máy đã gỡ, muốn gỡ hết thì anh gỡ nốt (rà soát lần 6: trước gặp cả lúc HRM đã hết phạt — anh đã gỡ nốt → khuyên thêm lại, sai)
//        'go_xong'— như trên mà HRM nay không còn phạt ở quán đó (đã gỡ hết — anh gỡ nốt theo lời 'godo') → không phải làm gì (không phải việc anh làm)
//        'go_du'  — như 'go_lai' mà HRM nay phạt lại đủ như lúc gửi máy (tiền mục gq ≥ tiền việc lỗi — anh đã thêm lại các ca máy gỡ) → không phải làm gì
//                   (rà soát lần 7: trước vẫn 'go_lai' — ngày đỏ mãi dù anh đã làm đúng lời dẫn). Chỉ khi file HRM trang đang so lấy SAU lúc máy báo lỗi (fileSau)
//        'xem'    — hoàn lại lỗi mà dòng nay lại cần đúng việc đó (việc đang tích, ô tích "đã Hoàn lại" — V.viec; hoặc V.khop mà file HRM lấy TRƯỚC lúc máy lỗi;
//                   Chủ không bỏ tích việc đó) → không Thử lại (Thử lại là máy xoá việc đó trên HRM); Chốt ngày cũng không gửi lại (sổ đã có dòng hoàn lại) →
//                   anh xem trên HRM: thiếu thì lập tay, đã có thì lấy lại số liệu HRM. Rà soát lần 6: trước chỉ so với việc sẽ gửi nên trên trang thật không bao giờ ra 'xem'
//        'da_co'  — hoàn lại lỗi mà dòng nay lại cần đúng việc đó và HRM vẫn CÓ đúng việc đó (V.khop) theo file lấy SAU lúc máy lỗi → không phải làm gì
//                   (rà soát lần 7: trước 'xem' — ngày đỏ mãi, không có lối ra: lời dẫn bảo xem trên HRM mà HRM đã đúng)
//      Rà soát lần 8: lượt máy lỗi thì dừng, không lấy file HRM mới → file trên web thường là file từ TRƯỚC lúc máy gỡ dở / hoàn lại; số trong file đó không nói được
//        HRM sau lần lỗi (lần 7 kết luận nhầm "HRM đã đủ / vẫn có — không phải làm gì"). go_du / da_co chỉ khi o.at (= ctx.fileAt của trang — gioFile) > lúc máy báo lỗi
//        (lam_luc của 'loi', xoa_luc của 'loi_xoa' — cùng dạng 'YYYY-MM-DD HH:MM:SS'); không biết giờ file → coi như file cũ (go_lai / xem — việc anh phải xem)
//        'cu'     — bù giờ / gỡ lịch lỗi mà dòng nay cần số khác: Chốt ngày giữ việc cũ, không làm số mới → không Thử lại (máy làm số cũ); anh sửa tay trên HRM
//        'doi'    — (ngày đã chốt) việc lỗi khác số với việc dòng nay cần → không Thử lại; muốn máy làm theo số mới: Mở lại ngày rồi Chốt ngày lại
//        'hoan'   — (ngày chưa chốt) số đã khác / dòng không cần nữa: Chốt ngày hoàn lại việc lỗi (rồi làm việc mới nếu có) — không phải bấm gì
//        'khong'  — dòng nay không cần việc này nữa (hoặc HRM đã có đúng việc đó, máy đang bỏ qua) → không Thử lại, không phải làm gì
//      Tháng đã Chốt tháng (ctx.V0 = việc máy tính như tháng chưa khoá — rà soát lần 6): xếp theo V0 (V của tháng khoá dồn mọi việc sang bỏ qua → trước xếp sai:
//      việc còn cần thành 'khong', gỡ một phần thành 'go_lai'); chữ dẫn (chuLoi o.thang) nói phải Mở lại tháng trước.
export const LOI_SO = new Set(['loi', 'loi_xoa']);
export const LOI_CAN = new Set(['thu', 'godo', 'go_lai', 'xem', 'cu', 'doi']);   // việc lỗi anh phải làm (Thử lại / sửa trên HRM / mở lại ngày)
export const goMotPhan = (s) => s?.trang === 'loi' && (String(s?.nguon ?? '') === 'gq' || /^gq:/.test(String(s?.k ?? ''))) && Array.isArray(s?.go) && s.go.length > 0;
// o = { V (việc máy của ngày: viec / bo / khop), boTich (khoá blb Chủ đã bỏ tích), d, at (giờ số HRM trong file trang đang so còn đúng — ctx.fileAt, gioFile) } — thiếu V thì chỉ so với viec
const daBoTich = (o, k) => !!o?.boTich && [k, banViec(k)].filter(Boolean).some((x) => o.boTich.has(khoaBoTich(o.d, x)));
// giờ số HRM trong file trang đang so còn đúng với HRM (rà soát lần 8 — ctx.fileAt của trang, cho fileSau): muộn hơn giữa giờ lưu file (at = meta.at) và giờ số HRM
//   của lần máy lấy file cuối mà file trên web KHỚP HRM (lấy mà HRM không đổi thì web không lưu lại file — chỉ ghi nhật ký máy). Cùng dạng 'YYYY-MM-DD HH:MM:SS'.
//   Máy chủ tệp 370 (rà soát lần 9 + lần 10): khop = app_bln_thang.nk_thang[tháng].tinh_khop = lần máy bấm Tính lại lương cuối mà SAU đó máy lấy file khớp
//     ("đã lưu số liệu mới" / "HRM không đổi so với bản đang lưu"; bỏ "tháng đã chốt bảng công — không ghi đè": HRM đã KHÁC mà web không lưu file, hrm_nap.js).
//     Giờ Tính lại chứ không phải giờ lấy: HRM chỉ đổi số Báo cáo lương khi Tính lại lương, mà tháng đã Chốt tháng thì máy không Tính lại (choTinhLai, hrm_may.js)
//     — lần 9 tính giờ lấy: tháng đã chốt, lấy "HRM không đổi" không Tính lại cũng thành "file sau lúc lỗi" → 'go_du' / 'da_co' ("không phải làm gì") sai.
//     Vẫn tính cả lúc tháng đang chốt (lần 8 bỏ mọi lần lấy của tháng đang chốt → việc lỗi đã thành 'da_co' / 'go_du' nhờ Tính lại + lấy khớp trước Chốt tháng
//     lại đỏ sau Chốt tháng). null = máy chủ có khoá mà chưa lần Tính lại nào được lấy file khớp sau đó → chỉ giờ lưu file.
//   Máy chủ cũ (không có khoá tinh_khop — khop undefined): như lần 8 — lay = lần lấy cuối (mọi kết quả); tháng đang chốt bảng công (khoa = app_bang_cong.khoa:
//     qua_han mà chưa Mở lại, hoặc lấy trước lúc Mở lại — khoa.luc) thì không tính (có thể là lần 'da_chot').
export function gioFile({ at = '', lay = '', khoa = null, khop } = {}) {
  if (khop !== undefined) return [String(at || ''), String(khop || '')].filter(Boolean).sort().pop() || '';
  const l = String(lay || ''), ok = !!l && (!khoa?.qua_han || (!!khoa?.mo && l > String(khoa?.luc || '')));
  return [String(at || ''), ok ? l : ''].filter(Boolean).sort().pop() || '';
}
// tinh_khop của nhật ký máy một tháng (nk = nk_thang[tháng] của app_bln_thang): máy chủ chưa có tệp 370 (không có khoá) → undefined — gioFile dùng luật cũ;
//   có khoá mà null → null (gioFile chỉ dùng giờ lưu file)
export const tinhKhopOf = (nk) => (nk && typeof nk === 'object' && 'tinh_khop' in nk ? nk.tinh_khop : undefined);
// file HRM trang đang so lấy SAU lúc máy báo lỗi việc s (rà soát lần 8) — chỉ khi đó số HRM trong file mới nói được HRM sau lần lỗi.
//   Máy chủ ghi lúc lỗi: 'loi' → lam_luc, 'loi_xoa' → xoa_luc (tệp 312 / 317 / 328, dạng vn_now_text như giờ file). Thiếu một trong hai giờ → false (coi như file cũ)
export const fileSau = (o, s) => { const a = String(o?.at || ''), l = String((s?.trang === 'loi_xoa' ? s?.xoa_luc : s?.lam_luc) || '');
  return !!a && !!l && a > l; };
export function cachLoi(s, viec = [], o = {}) {
  const k = String(s?.k ?? ''), sd = { ...s, d: s?.d ?? s?.ngay }, V = o?.V || {}, cungK = (x) => String(x.k) === k && cungViec(x, sd);
  const v = (viec || []).find((x) => String(x.k) === k), cung = !!v && cungViec(v, sd);
  if (s?.trang === 'loi_xoa') { if (daBoTich(o, k)) return 'thu'; const co = (V.khop || []).some(cungK);
    return co && fileSau(o, s) ? 'da_co' : co || cung || (V.viec || []).some(cungK) ? 'xem' : 'thu'; }
  if (goMotPhan(s)) { if (v) return 'godo'; const x = [...(V.viec || []), ...(V.bo || [])].find((y) => String(y.k) === k);
    return !x ? 'go_xong' : num(x.tien) > 0 && num(s.tien) > 0 && num(x.tien) >= num(s.tien) && fileSau(o, s) ? 'go_du' : 'go_lai'; }
  if (cung) return 'thu';
  if (v) return s?.loai === 'gio' || laGo(s) ? 'cu' : 'doi';
  return 'khong';
}
// chữ dẫn của việc lỗi (cach 'thu' chỉ có chữ khi tháng đã Chốt tháng — còn lại nút / lời Thử lại do trang vẽ). o.thang = tháng đã Chốt tháng (máy không làm gì nữa)
const daGo = (s) => (Array.isArray(s?.go) && s.go.length ? ` (đã gỡ: ${s.go.map((h) => h?.ca || '?').join(', ')})` : '');
// rà soát lần 9 + 10: việc anh làm tay trên HRM thì web chỉ thấy khi máy Tính lại lương rồi lấy file HRM SAU lúc đó (lượt máy lỗi dừng — không Tính lại, không lấy
//   file mới) — mọi lời "anh … trên HRM" kèm cách cho web thấy. Nút "Lấy lại số liệu HRM" (khung "Tự lấy từ HRM" đầu trang) chỉ có ở máy Mac cài tiện ích HRM — máy
//   khác khung đó ghi "máy này chưa cài tiện ích" (lần 10 ghi rõ trong lời dẫn). Tháng chưa Chốt tháng: tiện ích bấm Tính lại lương rồi lấy file (tinh_khop của tệp 370).
//   Tháng đã Chốt tháng (o.thang): tiện ích KHÔNG Tính lại (choTinhLai, hrm_may.js) nên file lấy về vẫn là số lần Tính lại cũ, web không thấy việc anh sửa (lần 9 khuyên
//   bấm nút cả lúc này — việc vẫn đỏ mãi) → Chủ Mở lại tháng rồi mới bấm, xong Chốt tháng lại
const LAY_LAI = 'bấm "Lấy lại số liệu HRM" ở đầu trang (máy Mac có tiện ích HRM) để web thấy';
const layLai = (o) => (o?.thang ? `Chủ Mở lại tháng, ${LAY_LAI} rồi Chốt tháng lại — tháng đang Chốt tháng thì máy không Tính lại lương trên HRM nên lấy file chưa thấy việc anh sửa`
  : LAY_LAI);
export const chuLoi = (cach, s, o = {}) => ({
  // o.chua = ngày chưa chốt mà việc không ở dòng khoá (nút Thử lại chỉ có sau khi Chốt ngày)
  thu: o?.thang ? (o?.chua ? `tháng đã Chốt tháng nên chưa Chốt ngày được, máy không làm lại — muốn máy làm: Chủ Mở lại tháng, Chốt ngày rồi bấm Thử lại ở mục "Việc máy lỗi" của ngày; hoặc anh sửa tay trên HRM rồi ${layLai(o)}`
    : `tháng đã Chốt tháng nên máy không làm lại — muốn máy làm: Chủ Mở lại tháng rồi bấm Thử lại; hoặc anh sửa tay trên HRM rồi ${layLai(o)}`) : '',
  godo: `máy đã gỡ một phần lịch${daGo(s)} rồi lỗi — máy không làm lại được: anh gỡ nốt trên HRM, gỡ xong thì ${layLai(o)}`,
  go_lai: `máy đã gỡ một phần lịch${daGo(s)} rồi lỗi, mà dòng nay không còn cho máy gỡ (theo file HRM đang so, quán này vẫn còn phạt) — giữ phạt HRM thì anh thêm lại trên HRM các ca máy đã gỡ; muốn gỡ hết thì anh gỡ nốt trên HRM; làm xong (hoặc đã làm rồi) thì ${layLai(o)}`,
  go_xong: `máy đã gỡ một phần lịch${daGo(s)} rồi lỗi, nay HRM không còn phạt ở quán này (đã gỡ hết) — không phải làm gì`,
  go_du: `máy đã gỡ một phần lịch${daGo(s)} rồi lỗi, nay HRM đã phạt lại đủ như trước (đã thêm lại các ca máy gỡ) — không phải làm gì`,
  xem: `máy hoàn lại lỗi, mà dòng nay lại cần đúng việc này — không Thử lại (Thử lại là máy xoá việc đó trên HRM), máy cũng không tự lập lại: anh xem trên HRM — thiếu thì lập tay; lập xong (hoặc HRM đã có) thì ${layLai(o)}`,
  da_co: 'máy hoàn lại lỗi, nay dòng lại cần đúng việc này và HRM vẫn có đúng việc đó — không phải làm gì',
  cu: `việc lỗi là số cũ, dòng nay cần số khác — máy không tự làm số mới: anh sửa tay trên HRM, sửa xong thì ${layLai(o)}`,
  doi: o?.thang ? `số nay khác số của việc lỗi — không Thử lại; tháng đã Chốt tháng: muốn máy làm theo số mới, Chủ Mở lại tháng, Mở lại ngày rồi Chốt ngày lại; hoặc anh sửa tay trên HRM rồi ${layLai(o)}`
    : 'số nay khác số của việc lỗi — không Thử lại; muốn máy làm theo số mới: Chủ Mở lại ngày rồi Chốt ngày lại',
  hoan: o?.thang ? `số đã khác / dòng nay không cần việc này — tháng đã Chốt tháng nên chưa Chốt ngày được: muốn máy hoàn lại, Chủ Mở lại tháng rồi Chốt ngày; hoặc anh sửa tay trên HRM rồi ${layLai(o)}`
    : 'số đã khác / dòng nay không cần việc này — sau khi Chốt ngày máy hoàn lại việc lỗi, không phải bấm gì',
  khong: 'dòng nay không cần việc này nữa (hoặc HRM đã có) — không Thử lại, không phải làm gì',
}[cach] || '');
// ngữ cảnh để XẾP việc lỗi: tháng đã Chốt tháng thì dùng việc máy tính như tháng chưa khoá (ctx.V0) — chỉ để xếp, không dùng để gửi máy
const ctxLoi = (ctx) => (ctx?.V0 ? { ...ctx, V: ctx.V0 } : ctx);

// ---- việc máy của một ngày CHƯA CHỐT so với sổ máy (rà soát 31/12 lần 3; lần 5 chuyển từ bln_loai_tinh.js sang đây — trang ngày dùng chung):
//      Chốt ngày sẽ làm gì với từng việc — đúng goiChot của trang ngày, không tự so. may = dòng sổ của ngày (app_bln_ngay_doc().may; [] = chưa có việc nào trong sổ).
//      Trả { tt: Map khoá việc → { tt, v, s, cach? }, hoan: Map khoá dòng → [dòng sổ], loi: Map khoá dòng → [dòng sổ], cach: Map id dòng sổ → cách (cachLoi) }:
//      'moi' = Chốt ngày gửi máy (chưa có trong sổ) · 'doi' = sổ còn việc cũ cùng khoá mà khác số → Chốt ngày huỷ / hoàn lại rồi gửi việc mới (s = dòng sổ cũ)
//      · 'cho' = đã trong sổ, chờ Chốt ngày (lần Chốt ngày trước rồi Mở lại ngày) · 'loi' = máy làm LỖI (lỗi / hoàn lại lỗi): Chốt ngày giữ nguyên, máy không tự làm lại —
//      cach nói anh phải làm gì (lần 5: chỉ 'thu' mới Thử lại) · 'so' = máy đã nhận việc sớm (Sửa các dòng đã chọn) / đã làm / đã hoàn lại (s = dòng sổ).
//      hoan = dòng sổ máy đã nhận / đã làm mà nay không cần (cả việc cũ cùng khoá khác số — 'doi') → Chốt ngày huỷ / hoàn lại trên HRM.
//      loi = dòng sổ máy làm LỖI mà Chốt ngày để nguyên (cả việc dòng nay không cần — cach 'khong' / 'go_lai' — và việc lỗi cũ đã có việc mới cùng khoá);
//      cach có cả việc lỗi Chốt ngày hoàn lại ('hoan').
//      Rà soát lần 6: việc lỗi xếp theo cả việc ngày đó muốn mà không gửi (V.viec — ô tích tắt / "đã Hoàn lại", V.khop — HRM đã có, V.bo — máy bỏ qua) và dấu bỏ tích;
//      tháng đã Chốt tháng thì xếp như tháng chưa khoá (ctx.V0 — ctxLoi).
export function viecNgayTt({ d, rows = [], ctx = {}, may = [] }) {
  const cL = ctxLoi(ctx), { viec, V } = chotTinh({ d, rows, ctx: cL }), { moi, xoa: X } = soVoiSo(viec, (may || []).map((s) => ({ ...s, d: s.ngay })), V), xoa = new Set(X.map((s) => String(s.id)));
  const tt = new Map(), hoan = new Map(), loi = new Map(), cu = new Map(), so = new Map(), cach = new Map(), oL = { V, boTich: cL?.boTich, d, at: cL?.fileAt };
  const them = (M, s) => { const dg = String(s.dong); (M.get(dg) || M.set(dg, []).get(dg)).push(s); };
  for (const s of may || []) { const k = String(s.k), xo = xoa.has(String(s.id));
    if (LOI_SO.has(s.trang)) cach.set(String(s.id), xo ? 'hoan' : cachLoi(s, viec, oL));
    if (xo) { cu.set(k, s); if (s.trang !== 'cho' || s.som) them(hoan, s); }
    else { if (LOI_SO.has(s.trang)) them(loi, s); if (s.trang !== 'huy' && s.trang !== 'lam_lai') so.set(k, s); } }   // sổ xếp theo thứ tự ghi: dòng sau là việc mới nhất của khoá đó
  for (const v of moi) tt.set(String(v.k), cu.has(String(v.k)) ? { tt: 'doi', v, s: cu.get(String(v.k)) } : { tt: 'moi', v, s: null });
  for (const [k, s] of so) if (!tt.has(k)) tt.set(k, LOI_SO.has(s.trang) ? { tt: 'loi', v: null, s, cach: cach.get(String(s.id)) } : { tt: s.trang === 'cho' && !s.som ? 'cho' : 'so', v: null, s });
  return { tt, hoan, loi, cach };
}
export const CON_MAY = new Set(['moi', 'doi', 'cho']);   // việc Chốt ngày còn phải làm trên HRM (việc lỗi không tự làm lại — đếm riêng)

// ---- việc lỗi của một ngày: [{ s (dòng sổ), cach }]. chot = ngày đã chốt (không còn Chốt ngày: mọi việc lỗi, xếp theo việc ngày đó nay còn muốn);
//      ngày chưa chốt: viecNgayTt (cach 'hoan' = Chốt ngày hoàn lại). doc = app_bln_ngay_doc (null / lỗi → []).
export function loiNgay({ d, rows = [], ctx = {}, doc = null, chot = false }) {
  const may = doc && !doc.loi ? doc.may || [] : [], ds = may.filter((s) => LOI_SO.has(s.trang)); if (!ds.length) return [];
  if (chot) { const cL = ctxLoi(ctx), { viec, V } = chotTinh({ d, rows, ctx: cL }), oL = { V, boTich: cL?.boTich, d, at: cL?.fileAt }; return ds.map((s) => ({ s, cach: cachLoi(s, viec, oL) })); }
  const T = viecNgayTt({ d, rows, ctx, may }); return ds.map((s) => ({ s, cach: T.cach.get(String(s.id)) || 'khong' }));
}

// ---- số việc lỗi anh phải làm của ngày ĐÃ CHỐT (rà soát lần 6 — dải ngày, ô Việc hôm nay, Cuối tháng): máy chủ đếm MỌI việc lỗi trong sổ (tt.may.loi), kể cả việc
//      dòng nay không cần (bù giờ lỗi anh đã sửa tay, phiếu anh đã lập tay trên HRM…) — việc đó không gỡ được khỏi sổ nên ngày đỏ mãi ("Lỗi · N"). Đếm theo sổ
//      (loiNgay chot, LOI_CAN). Trả null (người gọi dùng số máy chủ) khi chưa đọc được sổ hoặc sổ cũ (số việc lỗi trong sổ khác số máy chủ đếm).
export function loiChot({ d, rows = [], ctx = {}, doc = null, tt = {} } = {}) {
  if (!tt?.chot) return null;
  const tat = num(tt.may?.loi); if (!tat) return 0;
  if (!doc || doc.loi || (doc.may || []).filter((s) => LOI_SO.has(s.trang)).length !== tat) return null;
  return loiNgay({ d, rows, ctx, doc, chot: true }).filter((y) => LOI_CAN.has(y.cach)).length;
}

// ---- số việc máy của ngày CHƯA CHỐT theo sổ máy (rà soát lần 5 — đầu ngày + thanh Chốt ngày + hộp hỏi Chốt): may = việc máy làm trên HRM sau khi Chốt ngày
//      (việc mới · việc trong sổ còn chờ · việc cũ máy phải hoàn lại trên HRM) — không đếm việc máy đã làm / đã nhận sớm / lỗi; loi = việc lỗi anh phải làm (LOI_CAN).
//      doc = sổ của ngày; chưa đọc (null / lỗi) thì so = false, may = nCu (số cũ: mọi việc đang tích — trangNgay().n.may), loi = 0.
//      dong (rà soát lần 6, chỉ khi so): Map khoá dòng → số việc máy sẽ làm của dòng — chip "N máy sẽ sửa" ở đầu mỗi ca cộng theo dòng (trước đếm mọi ô tím đang tích → lệch số đầu ngày)
const hoanTrenHrm = (s) => s.trang !== 'cho' && s.loai !== 'gio' && !(s.loai === 'lich' && (s.co_san || (/^gq:/.test(String(s.k)) && !(Array.isArray(s.go) && s.go.length))));
export function mayDem({ d, rows = [], ctx = {}, doc = null, nCu = 0 }) {
  if (!doc || doc.loi) return { so: false, may: num(nCu), loi: 0 };
  const T = viecNgayTt({ d, rows, ctx, may: doc.may || [] }), dong = new Map(), them = (dg, n) => { if (dg == null || !n) return; dong.set(String(dg), (dong.get(String(dg)) || 0) + n); };
  let may = 0;
  for (const y of T.tt.values()) if (CON_MAY.has(y.tt)) { may += 1; them(y.v?.dong ?? y.s?.dong, 1); }
  for (const [dg, ds] of T.hoan) { const n = ds.filter(hoanTrenHrm).length; may += n; them(dg, n); }
  return { so: true, may, loi: [...T.cach.values()].filter((c) => LOI_CAN.has(c)).length, dong };
}

// ---- "Sửa các dòng đã chọn" (anh Tiến chốt 28/12/2026 — tệp 363, VÙNG KHOÁ 2): ngày CHƯA chốt, Chủ cho máy sửa HRM trước một số dòng.
//      Dòng được mời = dòng không còn chỗ chưa chọn (dòng còn chỗ cam là "chưa chắc" — không mời) và có việc máy chưa vào sổ: ô tím đang tích + việc anh chọn
//      (Máy gỡ lịch kiểu B, Máy bù cả ca). Trả [{ dong, r, viec: [việc kèm khoá dòng — p_moi của app_bln_sua_som], khoa: [khoá chọn của dòng — máy chủ khoá lại], chu }]
//      doc = app_bln_ngay_doc của ngày (sổ máy) — việc đã có trong sổ thì không mời lại (soVoiSo như goiChot).
//      Rà soát 31/12: sổ còn việc CÙNG KHOÁ mà KHÁC nội dung (Chốt ngày rồi Mở lại ngày, anh đổi cách chọn — vd Máy bù cả ca không phạt → có phạt quên, x2 99.000 → 120.000;
//      hoặc số đổi sau khi máy đã nhận việc sớm — sửa giờ buổi, file HRM mới) thì KHÔNG mời: app_bln_sua_som không huỷ được việc cũ — việc mới bị chỉ mục
//      hrm_sua_so_k_con bỏ qua và máy làm việc CŨ. Dòng đó để Chốt ngày (goiChot gửi p_xoa huỷ / hoàn lại việc cũ rồi thêm việc mới); riêng việc cũ máy đã nhận sớm
//      mà chưa làm (chờ, som) ở dòng CÒN KHOÁ (doc.khoa) thì máy sắp làm số cũ → lý do SUA_SOM_XUNG_SAP: Chủ Mở lại dòng (huỷ việc chưa làm) rồi gửi lại (rà soát lần 3).
//      Dòng không còn khoá (Chốt ngày đã bỏ khoá mọi dòng rồi Mở lại ngày) thì không có nút Mở lại dòng, máy chủ cũng không cho (app_bln_dong_mo đòi dòng khoá) → lý do
//      chung SUA_SOM_XUNG: Chốt ngày huỷ việc chưa làm / hoàn lại việc máy đã làm (rà soát lần 4).
//      suaSom trả thêm xung = [{ dong, r, ly }] để thanh của trang ngày và hộp "Cho máy sửa cả loạt" ghi lý do.
const RE_KHOA = /^[a-z0-9]{1,6}(:[0-9]{1,12}){1,4}$/;
export const SUA_SOM_XUNG = 'Sổ máy còn việc cũ của dòng này mà cách chọn hoặc số nay đã khác — máy không sửa sớm được: để Chốt ngày (máy huỷ hoặc hoàn lại việc cũ rồi làm theo số mới)';
export const SUA_SOM_XUNG_SAP = 'Máy đã nhận việc cũ của dòng này (chưa làm) mà cách chọn hoặc số nay đã khác — Chủ bấm Mở lại dòng ở trang ngày để huỷ việc cũ, rồi gửi lại';
export function suaSom({ d, rows = [], ctx = {}, doc = null }) {
  const c2 = { d, ...ctx }, N = nhomNgay(rows, c2), so = soChot(rows, c2), V = ctx.V || {}, may = (doc?.may || []).map((s) => ({ ...s, d: s.ngay })), out = [], xung = [], da = new Set();
  const khoaD = new Set((doc?.khoa || []).map((x) => String(x?.dong)));   // dòng đang khoá (máy đã nhận việc sớm) — chỉ dòng này có nút Mở lại dòng
  let i = 0;
  for (const b of N) for (const c of b.cs) c.rows.forEach((r, j) => { const x = c.xl[j], s = so[i++];
    if (x.con) return;
    const ks = x.tich.filter((t) => t.bat).flatMap((t) => t.ks);
    const viec = [...(V.viec || []).filter((v) => ks.includes(v.k)), ...x.goi].filter((v) => !da.has(v.k)).map((v) => ({ ...v, dong: s.dong }));
    const { moi, xoa } = viec.length ? soVoiSo(viec, may, V) : { moi: [], xoa: [] }; if (!moi.length) return;
    const trung = xoa.filter((y) => moi.some((v) => String(v.k) === String(y.k)));
    if (trung.length) { xung.push({ dong: s.dong, r, ly: khoaD.has(String(s.dong)) && trung.some((y) => y.trang === 'cho' && y.som) ? SUA_SOM_XUNG_SAP : SUA_SOM_XUNG }); return; }
    moi.forEach((v) => da.add(v.k));
    const khoa = [...new Set([...x.cho.flatMap((q) => q.nut.map((n) => n.k)), ...x.tich.map((t) => khoaBoTich(d, t.k))].map((k) => String(k || '')).filter((k) => RE_KHOA.test(k)))];
    const chu = [x.chon?.chu || '', ...x.tich.filter((t) => t.bat && t.ks.some((k) => moi.some((v) => v.k === k))).map((t) => t.chu)].filter(Boolean).join(' · ');
    out.push({ dong: s.dong, r, viec: moi, khoa, chu }); });
  return { ds: out, xung };
}
export function goiSuaSom(o) { return suaSom(o).ds; }

// ---- ngày đã chốt (phần việc 8, mục 8): so số HRM bây giờ (file đang có) với số lúc chốt → phần "HRM đổi sau chốt" + việc máy sửa lại được của từng dòng đỏ (kèm khoá dòng).
//      doc = app_bln_ngay_doc (so, ls, may); chưa nạp → null · coFile = đã có file HRM đủ phần tiền (chưa có thì không so — số bây giờ chưa đủ).
//      Việc sửa lại lấy từ việc trang đang tính (ctx.V của viecNgay) + việc Máy gỡ lịch kiểu B đã vào sổ (viecVoiB).
export function sauTinh({ d, rows = [], ctx = {}, doc = null, coFile = true }) {
  if (!doc) return null;
  const so = doc.so || [], may = doc.may || [], ls = lsNgay(doc.ls || []);
  const list = coFile && so.length ? soSauChot({ so, nay: soChot(rows, { d, ...ctx }), may }) : [];
  const t = sauNgay({ so, ls, may, list }), viec = viecVoiB(ctx.V, may), sua = new Map();
  for (const x of t.dong) { const v = suaLai(x, may, viec); if (v.length) sua.set(x.dong, v); }
  return { list, dong: t.dong, n: t.n, loi: t.loi, sua, ls };
}
