// HÀM THUẦN của thanh chọn ngày ở Duyệt theo buổi (anh Tiến duyệt 30/11/2026): gộp trạng thái ca → buổi → ngày. Không đọc máy chủ, không vẽ.
// Màu như Tổng quan › Cả tháng: d giờ sai (đỏ) · c còn chờ (vàng) · x đã duyệt xong (xanh) · k không ai nghỉ (xám) · t chưa chốt ca.
export const SH = ['Sáng', 'Chiều', 'Tối'];
const CHO = ['chua_phan_loai', 'cho_duyet', 'lech'], NANG = ['d', 'c', 'x', 'k'], TH = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const ngayTH = (d) => { const [y, m, n] = d.split('-').map(Number); return [y, m, n, new Date(Date.UTC(y, m - 1, n)).getUTCDay()]; };

// cho: ca còn chờ (danh sách đang có trong trang) · xong: ca đã duyệt · thang: app_cv_thang · ngay: { date, ros, gio } của ngày đang xem (mới hơn thang) · cs: chỉ một quán
export function gomCa({ cho, xong, thang, ngay, cs }) {
  const daCho = new Set((cho || []).map((r) => r.id)), daXong = new Set((xong || []).map((r) => r.id)), sai = new Set(((ngay && ngay.gio) || []).map((g) => g.report_id)), ca = new Map();
  const them = (r) => { if (!ca.has(r.id)) ca.set(r.id, { date: r.date, shift: r.shift, b: r.branch_id }); };
  const doThang = new Map(), stThang = new Map();
  for (const r of thang || []) { them(r); doThang.set(r.id, Number(r.do) || 0); stThang.set(r.id, r.st); }
  for (const r of (ngay && ngay.ros) || []) them({ id: r.report_id, date: ngay.date, shift: r.shift, branch_id: r.branch_id });
  for (const r of cho || []) them(r);
  for (const r of xong || []) them(r);
  const M = new Map();
  for (const [id, x] of ca) {
    if (!SH.includes(x.shift) || (cs && x.b !== cs)) continue;
    const chua = daCho.has(id), xongRoi = !chua && (daXong.has(id) || stThang.get(id) === 'da_duyet');
    const saiThang = (doThang.get(id) || 0) > 0;
    // ca đã duyệt xong không đỏ, như Tổng quan. Ngày đang xem theo danh sách mới nhất; nhưng danh sách đó có cả ca đã đối soát xong, nên ca không chờ phải được tháng xác nhận.
    const giosai = !xongRoi && (ngay && x.date === ngay.date ? sai.has(id) && (chua || saiThang) : saiThang);
    const c = giosai ? 'd' : chua ? 'c' : xongRoi ? 'x' : 'k';
    const k = `${x.date}|${x.shift}`, o = M.get(k);
    if (!o) M.set(k, { c, n: chua ? 1 : 0 }); else { o.n += chua ? 1 : 0; if (NANG.indexOf(c) < NANG.indexOf(o.c)) o.c = c; }
  }
  return M;
}

export const caCua = (M, d, s) => M.get(`${d}|${s}`) || { c: 't', n: 0 };
export const ngayCua = (M, d) => { const L = SH.map((s) => caCua(M, d, s)); return { c: NANG.find((z) => L.some((a) => a.c === z)) || 't', n: L.reduce((t, a) => t + a.n, 0) }; };
export const ngayCho = (M) => [...new Set([...M].filter(([, o]) => o.n).map(([k]) => k.split('|')[0]))].sort();
export const gan = (M, d) => { const L = ngayCho(M); return { truoc: L.filter((x) => x < d).pop() || '', sau: L.find((x) => x > d) || '' }; };
// Vào ngày thì mở ca nào: ca chờ đầu tiên → ca đang xem nếu có phiếu → ca có phiếu đầu tiên → ca đang xem.
export const vaoCa = (M, d, s0) => SH.find((s) => caCua(M, d, s).n) || (M.has(`${d}|${s0}`) ? s0 : SH.find((s) => M.has(`${d}|${s}`)) || s0 || SH[0]);
export const thangKhac = (M, th) => { const T = new Map(); for (const [k, o] of M) { const t = k.slice(0, 7); if (o.n && t !== th) T.set(t, (T.get(t) || 0) + o.n); } return [...T].sort((a, b) => (a[0] < b[0] ? -1 : 1)); };
export const oLich = (th) => { const [y, m] = th.split('-').map(Number); return { dau: (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, cuoi: new Date(Date.UTC(y, m, 0)).getUTCDate() }; };
export const thuNgay = (d, nay) => { if (!d) return 'Chọn ngày'; const [y, m, n, t] = ngayTH(d); return `${TH[t]}, ${n}/${m}${String(nay || d).slice(0, 4) === String(y) ? '' : `/${y}`}`; };
