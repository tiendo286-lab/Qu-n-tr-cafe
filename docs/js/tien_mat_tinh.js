// Ghép phiếu chi trả lương tiền mặt (tệp 233, anh Tiến duyệt 30/11/2026) — phần TÍNH, hàm thuần: khớp tên trong nội dung phiếu, gợi ý phiếu, dòng mặc định, chia tiền theo giờ.
// Web chỉ gợi ý, không tự ghép. Bài thử: kiem_tra/tien_mat_tinh.mjs

export const khongDau = (s) => String(s || '').replace(/đ/g, 'd').replace(/Đ/g, 'D').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const tu = (s) => khongDau(s).split(/[^a-z0-9]+/).filter(Boolean);
// Tên gọi = từ cuối của họ tên ("Trần Văn Bình" → binh); phải đứng thành một từ riêng trong nội dung phiếu
export const tenGoi = (name) => tu(String(name || '').replace(/\s+(nvm|cb)\s*$/i, '')).pop() || '';
// Người ngoài thường chỉ có tên gọi + biệt danh ("Khang Vĩnh"): khớp bất kỳ từ nào của tên
export const khopTen = (note, name, ngoai) => { const t = tenGoi(name), w = tu(note); return (!!t && w.includes(t)) || (!!ngoai && tu(name).some((x) => x.length > 1 && w.includes(x))); };
export const laLuong = (note) => tu(note).includes('luong');
export const conLai = (p) => Math.max(0, Number(p.amount) - Number(p.da_chia || 0));
const CA = { 'Sáng': 0, 'Chiều': 1, 'Tối': 2 };
export const cungCa = (n, p) => !!p.pay_report_id && n.report_id === p.pay_report_id;   // phiếu ngoài ca: pay_report_id = 0
// số ngày từ ngày làm tới ngày của phiếu (âm = phiếu trước ca)
export const cachNgay = (n, p) => Math.round((Date.parse(p.date + 'T00:00:00Z') - Date.parse(n.date + 'T00:00:00Z')) / 864e5);
export const trongHan = (n, p) => { const k = cachNgay(n, p); return k >= 0 && k <= 7; };
const dung = (p) => !p.khong_phai && conLai(p) > 0;

const chuaTra = (x) => x.st === 'chua' || x.st === 'doi';
export const haiCa = (note) => /(^|[^a-z0-9])(2 ?ca|hai ca)([^a-z]|$)/.test(khongDau(note));   // "2 ca", "hai ca"
// nội dung phiếu có nhắc đúng ngày của ca không ("120 lương … tối 10/11")
export const nhacNgay = (note, date) => [...String(note || '').matchAll(/(\d{1,2})\/(\d{1,2})/g)].some((m) => Number(m[1]) === Number(date.slice(8)) && Number(m[2]) === Number(date.slice(5, 7)));
// phiếu ghi ngay ở một ca KHÁC chưa có tiền của chính người đó → nhiều khả năng là trả cho ca kia
const choCaKhac = (n, p, ds) => (ds || []).some((x) => x.employee_id === n.employee_id && x.report_id !== n.report_id && chuaTra(x) && cungCa(x, p));

// Phiếu nên ghép cho một người ở một ca (phải có tên, trong 0–7 ngày sau ca, còn tiền):
//   hạng 0: cùng ca, hoặc nhắc đúng ngày của ca, hoặc phiếu hai ca cùng ngày · hạng 1: phiếu không thuộc ca nào khác của người đó (gồm phiếu ngoài ca).
// Không có thì null. Phiếu ghi ở ca KHÁC cùng ngày của chính người đó: xem phieuChung (chỉ nhắc, không gợi ý ghép).
export function goiYPhieu(n, phieu, ds) {
  const hang = (p) => (cungCa(n, p) || nhacNgay(p.note, n.date) || (haiCa(p.note) && p.date === n.date) ? 0 : !choCaKhac(n, p, ds) ? 1 : 9);
  const diem = (p) => [hang(p), cungCa(n, p) ? 0 : 1, laLuong(p.note) ? 0 : 1, cachNgay(n, p), p.branch_id === n.branch_id ? 0 : 1, CA[p.shift] ?? 9];
  const L = (phieu || []).filter((p) => dung(p) && trongHan(n, p) && khopTen(p.note, n.name, n.ngoai) && hang(p) < 9);
  L.sort((a, b) => { const x = diem(a), y = diem(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; });
  return L[0] || null;
}

// Không có phiếu riêng nhưng cùng ngày có phiếu ghi ở ca khác của chính người đó: có thể đã trả chung → chỉ nhắc
export const phieuChung = (n, phieu) => (phieu || []).find((p) => dung(p) && p.date === n.date && !cungCa(n, p) && khopTen(p.note, n.name, n.ngoai)) || null;

// Các dòng chọn sẵn khi ghép một người với một phiếu: chính người đó; người tiền mặt khác cùng ca chưa có tiền mà có tên trong phiếu ("lương lam + khải");
// cùng người, ca khác cùng ngày chưa có tiền nếu phiếu ghi hai ca ("2 ca", "hai ca").
export function dongMacDinh(n, p, ds) {
  const out = [n], chua = chuaTra, da = (x) => out.some((y) => y.report_id === x.report_id && y.employee_id === x.employee_id);
  for (const x of ds || []) if (!da(x) && chua(x) && x.report_id === n.report_id && x.employee_id !== n.employee_id && khopTen(p.note, x.name, x.ngoai)) out.push(x);
  for (const x of ds || []) if (!da(x) && chua(x) && x.employee_id === n.employee_id && x.date !== n.date && nhacNgay(p.note, x.date) && trongHan(x, p)) out.push(x);   // phiếu nhắc thêm ngày khác
  if (haiCa(p.note)) for (const x of ds || []) if (!da(x) && chua(x) && x.employee_id === n.employee_id && x.date === n.date && trongHan(x, p)) out.push(x);
  const tt = (x) => `${x.date}${CA[x.shift] ?? 9}`;   // theo thời gian, mở từ ca nào cũng ra cùng thứ tự; cùng ca thì người đang mở đứng trước
  return out.sort((a, b) => (tt(a) < tt(b) ? -1 : tt(a) > tt(b) ? 1 : 0));
}

// Chia tiền theo giờ, tròn nghìn, phần lẻ cho dòng đầu. Tổng luôn đúng bằng số tiền.
export function chia(tong, gio) {
  const t = Math.max(0, Math.round(Number(tong) || 0)), g = (gio || []).map((x) => Math.max(0, Number(x) || 0)), s = g.reduce((a, b) => a + b, 0), k = g.length;
  if (!k) return [];
  const r = g.map((x) => Math.floor((s ? t * x / s : t / k) / 1000) * 1000);
  r[0] += t - r.reduce((a, b) => a + b, 0);
  return r;
}

// Phiếu ghi rõ từng khoản ("70 tiền đá , 120 lương … tối 10/11 , 130 lương … sáng 11/11"): tách thành khoản. Số dưới 10.000 hiểu là nghìn.
// Chỉ tin khi mỗi khoản có đúng một số và các số cộng lại ĐÚNG BẰNG số tiền phiếu; không thì trả rỗng (chia theo giờ).
export function khoanGhi(p) {
  let s = String(p?.note || ''); for (let i = 0; i < 3; i++) s = s.replace(/(\d)[.,](\d{3})(?!\d)/g, '$1$2');
  const L = s.split(/[,;+()\n]/).map((chu) => ({ chu, so: [...khongDau(chu).replace(/\d{1,2}\/\d{1,2}(\/\d{2,4})?/g, ' ').matchAll(/(?:^|[^a-z0-9])(\d{2,})\s*[kd]?(?![a-z0-9])/g)].map((m) => Number(m[1])).map((x) => (x < 10000 ? x * 1000 : x)) }));
  if (L.some((x) => x.so.length > 1)) return [];
  const co = L.filter((x) => x.so.length).map((x) => ({ chu: x.chu, so: x.so[0] }));
  return co.length && co.reduce((t, x) => t + x.so, 0) === Number(p.amount) ? co : [];
}
// Số ghi cho đúng một người ở một ca: khoản có tên người đó, không nhắc ngày khác / ca khác. Không có, hoặc có hai khoản cùng hợp, thì null.
export function soGhi(n, p) {
  if (!n) return null;
  const L = khoanGhi(p).map((x, i) => ({ ...x, i })).filter((x) => { const w = tu(x.chu), ca = Object.keys(CA).filter((c) => w.includes(khongDau(c)));
    return khopTen(x.chu, n.name, n.ngoai) && (!/\d{1,2}\/\d{1,2}/.test(x.chu) || nhacNgay(x.chu, n.date)) && (!ca.length || ca.includes(n.shift)); });
  return L.length === 1 ? { so: L[0].so, i: L[0].i } : null;
}
// Số điền sẵn cho các dòng của một phiếu: số ghi trong nội dung (khi MỌI dòng đều có khoản riêng), không thì chia theo giờ.
export function chiaPhieu(p, L) {
  const g = (L || []).map((n) => soGhi(n, p));
  if (g.length && g.every(Boolean) && new Set(g.map((x) => x.i)).size === g.length) return { ghi: true, so: g.map((x) => x.so) };
  return { ghi: false, so: chia(Number(p.amount), (L || []).map((n) => n?.gio)) };
}

// Hai danh sách của nút "Trả tiền mặt": người chưa có phiếu (kèm phiếu gợi ý, mỗi phiếu chỉ gợi ý cho tới khi hết tiền) và phiếu lương chưa có người.
export function haiDanhSach(nguoi, phieu, cs) {
  const N = (nguoi || []).filter((n) => chuaTra(n) && (!cs || n.branch_id === cs)).map((n) => { const g = goiYPhieu(n, phieu, nguoi); return { ...n, goi_y: g, chung: g ? null : phieuChung(n, phieu) }; });
  const tat = (nguoi || []).filter(chuaTra), coGoiY = new Set(tat.map((n) => goiYPhieu(n, phieu, nguoi)).filter(Boolean).map((p) => `${p.pay_report_id}|${p.mkey}`));
  const P = (phieu || []).filter((p) => p.luong && dung(p) && !Number(p.da_chia || 0) && !coGoiY.has(`${p.pay_report_id}|${p.mkey}`) && (!cs || p.branch_id === cs));
  return { nguoi: N, phieu: P, khongThay: N.filter((n) => !n.goi_y).length };
}
