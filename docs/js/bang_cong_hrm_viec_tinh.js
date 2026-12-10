// Đối soát lương HRM › bước ③ (anh Tiến chốt 10/12/2026): trạng thái từng dòng, việc cần làm, phiếu gắn dòng, dòng đã khớp. Hàm thuần, không gọi máy chủ.
// Luật ô tích (spec 2026-12-10 mục 5③.3):
//   · HRM không có ca (thieu_hrm): không tích tay — file HRM mới có ca thì dòng tự mất và hiện xanh "đã khớp" (nhờ dấu nhớ `kh:`).
//   · Thiếu giờ ra / quên chấm công / đổi quán / HRM đang phạt / khác chi nhánh / khác ca: tích = đã sửa trên HRM → VÀNG "chờ file"; file mới khớp → xanh.
//   · HRM ít / nhiều giờ, Tiền mặt + HRM, HRM có web không (hoặc bấm Bù vào web — tệp 303): tích = để nguyên = xong (xanh).
//   · 10/12 anh Tiến: ca HRM CÓ chấm công (khác chi nhánh / khác ca / lệch giờ — `theoHrm`) thì lấy theo HRM: tích = xong (xanh), việc "Lấy theo HRM"; muốn web khớp thì nút Sửa web theo HRM.
//   · 10/12: ca HRM đã tự phạt quên chấm công mà web cũng phạt bỏ ca → dòng ĐỎ "phạt hai lần", còn mở tới khi chọn Giữ phạt của HRM (`phq:<id>`) hoặc của web (`phw:<id>`).
//   · Dòng cần phiếu (nghỉ trừ / phạt, x2, phiếu thêm tay, trừ âm tiền, tiền ăn thông ca): tích = ĐỒNG Ý LẬP PHIẾU (khoá `d…`) → vào file nhập HRM → vàng; file HRM có phiếu → xanh.
//   · Nghỉ / x2 không cần phiếu, đã khớp: chỉ xem (xanh).
// Dấu cũ `x2: tru: phat: am: tc: kt:` (nghĩa "đã làm trên HRM") không tính là đồng ý; dấu `lc:` cũ của thieu_hrm bỏ qua.
import { CA_SO, CS_SO, KIEU_SO } from './bang_cong_hrm_ca_tinh.js?v=2026.12.10.11';
import { dyK } from './bang_cong_hrm_tinh.js?v=2026.12.10.11';

export const VIEC = { hrm: 'Sửa trên HRM', theo: 'Lấy theo HRM', bu: 'Bù vào web', phieu: 'Lập phiếu trên HRM', duyet: 'Duyệt trên web' };
const TICH_VANG = new Set(['thieu_ra', 'quen_cc', 'doi_quan', 'quen_phat', 'khac_cs', 'khac_ca']);
const TICH_XONG = new Set(['gio_it', 'gio_nhieu', 'tm_trung', 'thua_hrm']);
export const NHOM = { 1: 'Thêm công / chấm công', 2: 'Thiếu giờ ra', 3: 'Khác chi nhánh', 4: 'Khác ca', 5: 'HRM có, web không', 6: 'Tiền mặt + HRM', 7: 'HRM ít giờ hơn', 8: 'HRM nhiều giờ hơn', 9: 'HRM đang phạt' };
const CS_TEN = Object.fromEntries(Object.entries(CS_SO).map(([k, v]) => [v, k])), CA_TEN = Object.fromEntries(Object.entries(CA_SO).map(([k, v]) => [v, k]));

// Đọc ngược khoá dòng lệch `lc:<e>:<yyyymmdd>:<số>` (hoặc `kh:` cùng dạng) → { e, d, cs, ca, nhom }
export function giaiKhoa(k) {
  const m = /^(?:lc|kh):(\d+):(\d{4})(\d\d)(\d\d):(\d+)$/.exec(String(k)); if (!m) return null;
  const so = Number(m[5]) % 1000;
  return { e: Number(m[1]), d: `${m[2]}-${m[3]}-${m[4]}`, cs: CS_TEN[Math.floor(so / 100)] || '', ca: CA_TEN[Math.floor(so / 10) % 10] || '', nhom: so % 10, k: `lc:${m[1]}:${m[2]}${m[3]}${m[4]}:${m[5]}` };
}

// Dòng lệch có ở lần so trước mà lần so mới không còn (anh đã sửa trên HRM / file mới đã khớp) → khoá nhớ `kh:` để hiện xanh thay vì biến mất (spec mục 8).
// Chỉ dòng chặn file (`khoa`) — dòng khác mất đi thì thôi.
export function nhoKhop(scCu, scMoi, xong = new Set()) {
  if (!scCu || !scMoi) return [];
  const moi = new Set(scMoi.lech.flatMap((p) => p.items.map((i) => i.k)));
  return scCu.lech.flatMap((p) => p.items).filter((i) => i.khoa && /^lc:/.test(i.k) && !moi.has(i.k) && !xong.has(i.k) && !xong.has(`kh:${i.k.slice(3)}`)).map((i) => `kh:${i.k.slice(3)}`);
}

const ttPhieu = (ph, xong) => { if (!ph.length) return null;
  if (ph.every((x) => x.s?.trang === 'co')) return 'xanh';
  return ph.every((x) => x.s?.trang === 'co' || xong.has(dyK(x.i.k))) ? 'vang' : 'mo'; };   // phiếu HRM đã có (kể cả HRM tự phạt) thì khỏi đồng ý

// SC = soCaHrm() + gopNghi(); P = phieuHrm(); T = phieuTrangThai().T; xong = Set mọi khoá đã tích của tháng; nguoi = người trong Bảng công (tên cho người chỉ còn dòng đã khớp).
// Sửa SC tại chỗ và trả lại. Mỗi dòng: viec, tt (mo | vang | xanh), tich (tay | khong | xem), ph [{ i, s }], dy [khoá đồng ý].
// Mỗi người: phLe (phiếu không gắn dòng nào), tc (tiền ăn thông ca), cu (dòng đã khớp), tt (xong | vang | mo), n, nx. SC.conLech, SC.dem.viec.
// Khoá phiếu phạt HRM đã tự phạt (gopNghi: khoản phạt `phieu: 'hrm_tu'`) — đưa cho phieuTrangThai / fileHrm.
// 10/12: anh chọn "Giữ phạt của web" (`phw:<id>`) thì phiếu phạt web vào file như thường; chưa chọn / giữ của HRM thì không vào file.
export const hrmTuPhat = (SC, xong = new Set()) => new Set((SC?.lech || []).flatMap((p) => p.items).filter((i) => i.ng?.muc?.some((m) => m.loai === 'phat' && m.phieu === 'hrm_tu') && !xong.has(`phw:${i.ng.id}`)).map((i) => `phat:${i.ng.id}`));

// bu = app_bc_hrm_bu_ds().ds (tệp 303): dòng HRM có web không đã bù vào web → hiện trong cu (xanh, có Bỏ bù).
export function danhDau(SC, P, T, xong = new Set(), nguoi = [], bu = []) {
  if (!SC) return SC;
  const NV = new Map((nguoi || []).map((r) => [Number(r.employee_id), r])), by = new Map(SC.lech.map((p) => [Number(p.e), p]));
  const khung = (e, code, name) => { if (!by.has(e)) { const r = NV.get(e), p = { e, code: code || r?.code || `#${e}`, name: name || r?.name || '', items: [] }; by.set(e, p); SC.lech.push(p); } return by.get(e); };
  const phOf = new Map();   // e → [P item chưa gắn]
  for (const p of P?.hrm || []) for (const i of p.items) { if (i.tm || !T?.has(i.k)) continue; (phOf.get(p.employee_id) || phOf.set(p.employee_id, []).get(p.employee_id)).push(i); khung(p.employee_id, p.code, p.name); }
  const gan = new Set();
  for (const p of SC.lech) for (const i of p.items) {
    const id = i.ng?.id ?? i.x2?.id, ks = i.ng ? [`tru:${id}`, `phat:${id}`] : i.x2 ? [`x2:${id}`] : [];
    i.ph = (phOf.get(Number(p.e)) || []).filter((x) => ks.includes(x.k)).map((x) => { gan.add(x.k); return { i: x, s: T.get(x.k), ok: xong.has(dyK(x.k)) }; });
    i.dy = i.ph.filter((x) => x.s?.trang !== 'co').map((x) => dyK(x.i.k));   // ô tích chỉ đồng ý những phiếu HRM chưa có
    const lech = (i.ng?.lech || i.x2?.lech || []).filter((x) => x !== 'thieu_phieu');
    if (i.ph.length) { i.tich = 'tay'; i.tt = ttPhieu(i.ph, xong); i.viec = i.tt === 'xanh' ? '' : 'phieu'; }
    else if (i.kieu === 'thieu_hrm') { i.tich = 'khong'; i.tt = 'mo'; i.viec = 'hrm'; }
    else if (TICH_VANG.has(i.kieu) && !i.theoHrm) { i.tich = 'tay'; i.tt = xong.has(i.k) ? 'vang' : 'mo'; i.viec = 'hrm'; }
    else if (TICH_XONG.has(i.kieu) || i.theoHrm) { i.tich = 'tay'; i.tt = xong.has(i.k) ? 'xanh' : 'mo'; i.viec = i.kieu === 'thua_hrm' ? 'bu' : i.theoHrm ? 'theo' : 'hrm'; }
    else if (i.kieu === 'nghi_cd' || (i.x2 && !i.x2.duyet)) { i.tich = 'tay'; i.tt = xong.has(i.k) ? 'xanh' : 'mo'; i.viec = 'duyet'; }
    else if (i.kieu === 'nghi_cong' || lech.length) { i.tich = 'tay'; i.tt = xong.has(i.k) ? 'xanh' : 'mo'; i.viec = 'hrm'; }
    else { i.tich = 'xem'; i.tt = 'xanh'; i.viec = ''; }
    const m2 = i.ng?.muc?.find((m) => m.loai === 'phat' && m.phieu === 'hrm_tu');
    if (m2) { i.p2 = { id: i.ng.id, hrm: m2.hrmTien ?? null, web: m2.tien ?? null, chon: xong.has(`phq:${i.ng.id}`) ? 'hrm' : xong.has(`phw:${i.ng.id}`) ? 'web' : '' };
      if (!i.p2.chon) { i.tt = 'mo'; i.viec = 'phieu'; } }
  }
  for (const [e, ds] of phOf) { const p = by.get(Number(e)); p.phLe = []; p.tc = [];
    for (const x of ds) { if (gan.has(x.k)) continue; const o = { i: x, s: T.get(x.k), dy: [dyK(x.k)], ok: xong.has(dyK(x.k)) }; o.tt = ttPhieu([o], xong); o.viec = o.tt === 'xanh' ? '' : 'phieu'; (x.loai === 'tc' ? p.tc : p.phLe).push(o); } }
  // dòng đã khớp: khoá `kh:` đã nhớ, hoặc dòng `lc:` anh đã tích mà file mới không còn
  const co = new Set(SC.lech.flatMap((p) => p.items.map((i) => i.k))), da = new Set();
  for (const b of bu || []) { const g = giaiKhoa(b.k); if (!g || co.has(g.k) || da.has(g.k)) continue; da.add(g.k); const p = khung(g.e); (p.cu ||= []).push({ ...g, cs: b.cs || g.cs, ca: b.ca || g.ca, bu: b }); }
  for (const k of xong) { const g = giaiKhoa(k); if (!g || co.has(g.k) || da.has(g.k)) continue; da.add(g.k); const p = khung(g.e); (p.cu ||= []).push(g); }
  const xep = (a, b) => String(a).localeCompare(String(b), 'vi', { numeric: true });
  SC.lech.sort((a, b) => xep(a.code, b.code));
  const dv = { hrm: 0, theo: 0, bu: 0, phieu: 0, duyet: 0 };
  for (const p of SC.lech) { p.phLe ||= []; p.tc ||= []; p.cu ||= []; p.cu.sort((a, b) => a.d.localeCompare(b.d) || a.k.localeCompare(b.k));
    const tat = [...p.items.map((i) => i.tt), ...p.phLe.map((o) => o.tt), ...p.tc.map((o) => o.tt), ...p.cu.map(() => 'xanh')];
    p.n = tat.length; p.nx = tat.filter((t) => t === 'xanh').length; p.tt = p.nx === p.n ? 'xong' : tat.includes('mo') ? 'mo' : 'vang';
    for (const o of [...p.items, ...p.phLe, ...p.tc]) if (o.viec && o.tt !== 'xanh') dv[o.viec] += 1; }
  SC.dem.viec = dv;
  SC.conLech = SC.lech.flatMap((p) => p.items).filter((i) => i.khoa && i.tt === 'mo').length; SC.conVang = SC.lech.flatMap((p) => p.items).filter((i) => i.khoa && i.tt === 'vang').length;
  SC.conPhieu = SC.lech.reduce((a, p) => a + [...p.items.filter((i) => i.ph.length), ...p.phLe, ...p.tc].filter((o) => o.tt === 'mo').length, 0);
  return SC;
}
