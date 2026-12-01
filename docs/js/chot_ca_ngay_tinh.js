// HÀM THUẦN của trang Chốt ca xem từng ngày (anh Tiến duyệt 01/12/2026). Không đọc máy chủ, không vẽ.
// Dòng phiếu (app_ca_lich): { id, b quán, d ngày, s ca, st trạng thái phiếu, rc trạng thái đối soát, q = người xem đối soát được quán này, ds = trạng thái nhẹ của ca chưa đối soát xong }
export const START = '2026-11-01';   // ngày bắt đầu dùng web — trước ngày này không báo "Thiếu phiếu"
const SH = ['Sáng', 'Chiều', 'Tối'], X2 = 'Chờ duyệt x2', NANG = ['miss', 'wait', 'dang', 'kt', 'hold', 'done', 'ok'], CHUA = ['miss', 'wait', 'dang', 'kt', 'hold'];
const cong = (d, k) => new Date(Date.parse(d + 'T00:00:00Z') + k * 864e5).toISOString().slice(0, 10);
const cach = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
const that = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !Number.isNaN(Date.parse(d + 'T00:00:00Z')) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
const max = (a, b) => (a > b ? a : b), min = (a, b) => (a < b ? a : b);
const thu2 = (d) => cong(d, -((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7));

export const kepNgay = (d, today) => (that(d) ? max(START, min(d, today)) : today);
// Mở ngày nào: ?ngay= → ?tuan= (cùng tuần với hôm nay thì hôm nay) → 0–5 giờ sáng mà hôm qua còn ca dở thì hôm qua → hôm nay
export function ngayMo({ ngay, tuan, today, gio, dang }) {
  if (that(ngay)) return { day: kepNgay(ngay, today), quaDem: false };
  if (that(tuan)) return { day: thu2(tuan) === thu2(today) ? today : kepNgay(thu2(tuan), today), quaDem: false };
  return gio < 5 && dang && today > START ? { day: cong(today, -1), quaDem: true } : { day: today, quaDem: false };
}
// Cần đọc phiếu của những khoảng nào: ±6 ngày quanh ngày xem (biết quán có đang dùng phiếu không) và 13 ngày trước hôm nay (phiếu dở 7 ngày + 6 ngày để biết quán chưa dùng)
export function khoang(day, today) {
  const a = max(START, cong(day, -6)), b = max(START, cong(today, -13));
  if (cach(min(a, b), today) <= 92) return [[min(a, b), today]];
  return [[a, min(cong(day, 6), today)], [b, today]];
}

export function soPhieu(L) {
  if (!Array.isArray(L)) return null;
  const coNgay = new Map(), o = new Map();
  for (const r of L) { if (!coNgay.has(r.b)) coNgay.set(r.b, new Set()); coNgay.get(r.b).add(r.d); o.set(`${r.b}|${r.d}|${r.s}`, r); }
  return { coNgay, o };
}
// Quán chưa dùng phiếu (anh Tiến chọn a): ngày nằm trong khoảng từ 7 ngày liền không có phiếu nào, tính từ START tới hôm nay
export function chuaDung(co, d, today) {
  const C = co || new Set(); if (C.has(d)) return false;
  let n = 1; for (let k = 1; k < 7 && n < 7; k++) { const x = cong(d, -k); if (x < START || C.has(x)) break; n += 1; }
  for (let k = 1; k < 7 && n < 7; k++) { const x = cong(d, k); if (x > today || C.has(x)) break; n += 1; }
  return n >= 7;
}

export function loaiO(r, { d, today, chua }) {
  if (!r) return d < today && d >= START && !chua ? 'miss' : 'none';
  if (r.st !== 'hoan_thanh') return 'dang';
  if (!r.q) return 'ok';
  if (r.rc === 'hoan_thanh') return 'done';
  if (!r.ds) return 'wait';
  const t = r.ds.tien?.st, thieu = r.ds.viec?.thieu || [];
  if (t === 'kt') return 'kt';
  return thieu.some((v) => v !== X2) || (!r.ds.viec?.xong && !thieu.length) || !['lech', 'ok'].includes(t) ? 'wait' : 'hold';   // như dsKind ở chot_ca.js
}
export const mauNgay = (K) => NANG.find((z) => K.includes(z)) || 'none';
export const chuaXong = (K) => K.filter((z) => CHUA.includes(z)).length;

// Phiếu đang chốt dở / thiếu trong 7 ngày trước hôm nay, mới nhất trước, cùng ngày theo thứ tự quán rồi ca. boNgay: ngày đang xem (đã hiện ở thẻ).
export function phieuDo({ quan, S, today, boNgay = '' }) {
  const out = [];
  for (let k = 1; k <= 7; k++) { const d = cong(today, -k); if (d < START || d === boNgay) continue;
    for (const q of quan) for (const s of SH.filter((x) => q.ca.includes(x))) {
      const r = S.o.get(`${q.id}|${d}|${s}`) || null, z = loaiO(r, { d, today, chua: chuaDung(S.coNgay.get(q.id), d, today) });
      if (z === 'miss' || z === 'dang') out.push({ b: q.id, code: q.code, d, s, k: z, id: r ? r.id : null }); } }
  return out;
}
