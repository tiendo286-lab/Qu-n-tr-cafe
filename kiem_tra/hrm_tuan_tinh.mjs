// Bài thử hàm thuần docs/js/hrm_tuan_tinh.js (phần 3 đối soát HRM tuần — máy sửa HRM cho tuần đã chốt). Dữ liệu giả, tên giả.
// Chạy: node kiem_tra/hrm_tuan_tinh.mjs
import './_dem_jsc.js';   // jsc không có console / process
import { docLuongHrm, phieuHrm, phieuTrangThai } from '../docs/js/bang_cong_hrm_tinh.js';
import { bangLuongNgay, khoaChot, khoaChotHrm, khoaNghiViec, khoaThu } from '../docs/js/bang_luong_ngay_tinh.js';
import { apDungGhep } from '../docs/js/bln_cuoi.js';   // 19/12: ghép mã thử việc → mã HRM (trang làm trước khi lập phiếu / so)
import { viecThang } from '../docs/js/bln_ngay_tinh.js';   // 19/12 phần việc 4: việc máy cả tháng cho trang ngày
import { MAX_VIEC, PHAT_HRM_CA, catLuot, PHAT_QUEN_HRM, anhHrm, banViec, cungViec, doiHrm, fileCu, fileCuNgay, fileMay, ganEmail, hangCa, maSo, laGo, laKieuB, mayLo, soThay, soVoiSo, thangCua, thayTren, timMaSo, viecKieuB, viecTuan, viecVoiB, PHAT_BU_CA, laBuCa, viecBuCa } from '../docs/js/hrm_tuan_tinh.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const CSH = { LHP: 'Milano coffee LHP', 'ĐK': 'Milano Coffee Đông Khê', HS: 'Milano Coffee Hồ Sen', LL: 'LeLa Cafe', LLB: 'LELA WORKING BOX' };
const KHUNG = { 'Ca Sáng': '06:45 - 12:30', 'Ca chiều': '12:30 - 17:30', 'Ca tối': '17:30 - 23:00' };
const DAU_CA = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Lương cơ bản', 'Loại hợp đồng', 'Mức lương tính công', 'Chi nhánh', 'Bộ phận', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc', 'Giờ check-in thực tế', 'Giờ check-out thực tế', 'Số giờ làm việc', 'Số giờ làm việc quy đổi', 'Lương', 'Phạt Đi muộn', 'Phạt Về sớm', 'Phạt Quên checkin', 'Phạt Quên checkout', 'Phạt Không hoàn thành giao việc', 'Phụ cấp ca', 'Thực nhận'];
const DAU_NGAY = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Bộ phận', 'Loại nhân viên', 'Loại hợp đồng', 'Chi nhánh', 'Số ca', 'Giờ thực tế', 'Giờ tính lương', 'Lương hệ số', ' Lương ngày', 'Tổng số tiền phụ cấp', 'Phiếu cộng tiền', 'Tổng số tiền phạt', 'Phiếu trừ tiền', 'Thực nhận', 'Ghi chú'];
const DAU_PH = ['Mã nhân viên', 'Nhân viên', 'Loại phiếu', 'Tên phiếu', 'Loại', 'Phạm vi', 'Ngày áp dụng', 'Giá trị', 'Ghi chú'];
const dmy = (d) => { const [y, m, x] = d.split('-'); return `${x}/${m}/${y}`; };
// một dòng "Lương theo ca" (lương giờ 20.000đ); o.loai = cột Loại ca, o.tg = cột Thời gian ca làm việc (mặc định theo tên ca)
const hc = (ma, d, cs, ca, o = {}) => { const muc = o.muc ?? 20000, gio = o.gio ?? 5.75, luong = Math.round(gio * muc);
  return [dmy(d), 'T2', 'Hrm ' + ma, ma, 'Bán thời gian', muc, 'Chính thức', muc, CSH[cs] || cs, 'Phục vụ', ca, o.loai ?? 'Ca thường', 'tg' in o ? o.tg : KHUNG[ca] || '', o.vao ?? '06:44', 'ra' in o ? o.ra : '12:31', '05:45:00', gio, luong, 0, 0, 0, 0, 0, 0, luong]; };
// một dòng "Lương theo ngày" (chỉ cần Tổng số tiền phạt)
const hn = (ma, d, cs, phat) => [dmy(d), 'T2', 'Hrm ' + ma, ma, 'Phục vụ', 'PARTTIME', 'Chính thức', CSH[cs] || cs, 1, 0, 0, 0, 0, 0, 0, phat, 0, 0, null];
const hp = (ma, d, cs, tru, tien, ghi = '') => [ma, 'Hrm ' + ma, tru ? 'Phiếu trừ tiền' : 'Phiếu cộng tiền', 'Phiếu thử', 'Ngày cụ thể', CSH[cs] || cs, dmy(d), tien, ghi];
const file = (ca, ngay = [], phieu = []) => docLuongHrm({ 'Lương theo ca': [DAU_CA, ...ca], 'Lương theo ngày': [DAU_NGAY, ...ngay], 'Phiếu cộng tiền, trừ tiền': [DAU_PH, ...phieu] });
const w = (e, d, cs, ca, o = {}) => ({ e, code: String(e), name: 'Web ' + e, d, cs, ca, in: o.in ?? '06:45', out: o.out ?? '12:30', r: o.r ?? 1000 + e, gio: o.gio ?? 5.75, ft: false, ft_phu: false, tm: false, cash: null, cash_hong: false });
const nv = (e, o = {}) => ({ employee_id: e, code: String(e), name: 'Web ' + e, pay_cash: false, am: [], ...o });
// một dòng nghỉ / làm thay đã duyệt (covers của app_bang_cong)
const cv = (id, o = {}) => ({ id, approved: true, date: N, branch: 'LHP', shift: 'Sáng', report_id: 500 + id, x2: false, helper: null, helper_id: null, thay_tinh: true, outsider: false,
  absent_id: 7, absent: '7 – Web 7', nghi_tinh: true, reason: 'viec_rieng', reason_label: 'Việc riêng', hours: 5.75, fine: 0, ...o });
const thay = (id, gio, o = {}) => cv(id, { x2: true, helper: '8 – Web 8', helper_id: 8, hours: gio, ...o });   // người 8 làm thay người 7, x2
const TU = '2026-11-02', N = '2026-11-05', KHAC = '2026-11-03';   // tuần T2 02/11 – CN 08/11
const MA7 = hc('007', KHAC, 'LHP', 'Ca Sáng'), MA8 = hc('008', KHAC, 'LHP', 'Ca Sáng');   // để mã 007 / 008 có trong file HRM, lương giờ 20.000đ
// duyet = khoá anh đã bấm ở bảng lương theo ngày (Duyệt giờ lệch, Chốt theo web / HRM…) — như napThang truyền cho bangLuongNgay
const dung = ({ rows = [nv(7), nv(8)], covers = [], X = {}, W = [], ca = [MA7, MA8], ngay = [], phieu = [], L, duyet = [], G } = {}) => {
  const D = { rows, covers }; if (G) apDungGhep(W, D, G);   // như trang: ghép mã trước
  const LL = L === undefined ? file(ca, ngay, phieu) : L, P = phieuHrm(D, X), { T, hrmLe } = phieuTrangThai(P, LL);
  return { P, T, hrmLe, L: LL, B: bangLuongNgay({ W, L: LL, D, P, T, thang: '', duyet }) };
};
const chay = (o = {}) => { const { P, T, hrmLe, L, B } = dung(o); return viecTuan({ P, T, hrmLe, L, B, tu: o.tu ?? TU }); };
const tim = (ds, k) => ds.find((x) => x.k === k);

// ---- hằng số, mã sổ, tháng, hàng ca
ok(PHAT_HRM_CA === 200000 && MAX_VIEC === 60, '0a. mức HRM tự phạt một ca 200.000đ, tối đa 60 việc một lượt');
ok(maSo(7) === 'M7' && timMaSo('x2 5,75 giờ ca Sáng 05/11 · M12') === 12 && timMaSo('M12x') === null && timMaSo('') === null && timMaSo(null) === null && timMaSo('ghi M12') === null, '0b. mã sổ ở cuối ghi chú: "· M<số>"');
ok(JSON.stringify(thangCua('2026-12-28')) === '["2026-12","2027-01"]' && JSON.stringify(thangCua(TU)) === '["2026-11"]', '0c. tháng của tuần (tuần vắt hai tháng → hai tháng)');
ok(JSON.stringify(hangCa('Tối')) === JSON.stringify({ ten: 'Ca tối', gio: '17:30 - 23:00' }) && hangCa('Sáng').ten === 'Ca Sáng' && hangCa('Sáng').gio === '06:45 - 12:30' && hangCa('Chiều').ten === 'Ca chiều' && hangCa('Chiều').gio === '12:30 - 17:30' && hangCa('') === null && hangCa('Full time') === null, '0d. hàng ca HRM của ca web');

// ---- A. phiếu x2
{ const V = chay({ covers: [thay(11, 5.75)] }), v = tim(V.viec, 'x2:11');
  ok(v && v.loai === 'cong' && v.nguon === 'x2' && v.e === 8 && v.ma === '008' && v.ten === 'Hrm 008' && v.d === N && v.ca === 'Sáng' && v.cs === 'LHP' && v.tien === 115000, 'A1. x2 HRM chưa có → phiếu cộng đúng tiền (giờ × lương giờ HRM)');
  ok(v && v.gc === 'x2 5,75 giờ ca Sáng 05/11 — làm hộ Web 7 (việc riêng)', 'A2. ghi chú phiếu x2 như file cuối tháng (kèm lý do x2 — 30/12)');
  ok(V.viec.length === 1 && !V.bo.length && !V.khop.length, 'A3. người nghỉ không nhờ quản lý tìm, không phạt → không có việc cho người nghỉ'); }
{ const V = chay({ covers: [thay(11, 5.75)], phieu: [hp('008', N, 'LHP', false, 115000)] }), k = tim(V.khop, 'x2:11');
  ok(!V.viec.length && k && /HRM đã có phiếu/.test(k.vi) && k.loai === 'cong' && k.tien === 115000 && k.d === N && k.cs === 'LHP', 'A4. HRM đã có phiếu x2 y hệt → không cần làm (giữ đủ số để so với sổ)'); }
{ const V = chay({ covers: [thay(11, 5.75, { helper: '9 – Web 9', helper_id: 9 })], rows: [nv(7), nv(9)] }), b = tim(V.bo, 'x2:11');
  ok(!V.viec.length && b && /không có mã 9/.test(b.vi) && b.e === 9, 'A5. người thay không có trên HRM → máy bỏ qua, ghi lý do'); }

// ---- B. trừ "nhờ quản lý tìm"
const NHO = { reason: 'nho_ql', reason_label: 'Nhờ quản lý tìm' };
{ const V = chay({ covers: [thay(12, 5.75, NHO)] }), v = tim(V.viec, 'tru:12');
  ok(v && v.loai === 'tru' && v.nguon === 'tru' && v.e === 7 && v.ma === '007' && v.tien === 115000 && v.cs === 'LHP' && /Nghỉ nhờ quản lý tìm ca Sáng 05\/11/.test(v.gc), 'B1. HRM không phạt ca nghỉ → phiếu trừ bằng tiền x2 người thay');
  ok(tim(V.viec, 'x2:12') && !tim(V.viec, 'bu:12'), 'B2. người thay vẫn có phiếu x2, không có phiếu chênh'); }
// phần 4 (anh Tiến chốt 17/12 "Đổi cho giống"): HRM đã tự phạt ca nhờ quản lý tìm → máy gỡ lịch ca đó (HRM bỏ phạt) + phiếu trừ đúng số web trừ; bỏ phiếu chênh (bu)
{ const V = chay({ covers: [thay(12, 5.75, NHO)], ngay: [hn('007', N, 'LHP', 200000)] }), t = tim(V.viec, 'tru:12'), g = tim(V.viec, 'go:12');
  ok(t && t.loai === 'tru' && t.nguon === 'tru' && t.e === 7 && t.tien === 115000 && g && g.loai === 'lich' && g.nguon === 'go' && g.ca === 'Sáng' && g.tien === 200000 && !V.viec.some((v) => v.nguon === 'bu') && !V.khop.some((v) => v.nguon === 'bu'),
    'B3. HRM đã tự phạt 200.000đ ca nhờ quản lý tìm, web trừ 115.000đ → phiếu trừ 115.000đ + gỡ lịch ca đó, không còn phiếu chênh');
  ok(g && g.gc === 'Gỡ lịch Ca Sáng 05/11 LHP — nghỉ nhờ quản lý tìm người, web trừ bằng phiếu trừ', `B4. ghi chú việc gỡ lịch (${g?.gc})`); }
{ const V = chay({ covers: [thay(12, 12.5, NHO)], ngay: [hn('007', N, 'LHP', 200000)] });
  ok(tim(V.viec, 'tru:12')?.tien === 250000 && tim(V.viec, 'go:12'), 'B5. web trừ 250.000đ, HRM phạt 200.000đ → phiếu trừ 250.000đ + gỡ lịch'); }
{ const V = chay({ covers: [thay(12, 10, NHO)], ngay: [hn('007', N, 'LHP', 200000)] });
  ok(tim(V.viec, 'tru:12')?.tien === 200000 && tim(V.viec, 'go:12') && !V.khop.length, 'B6. HRM phạt đúng bằng tiền trừ → vẫn phiếu trừ + gỡ lịch (HRM khớp web)'); }
{ const V = chay({ covers: [cv(12, NHO)] }), v = tim(V.viec, 'tru:12');
  ok(v && v.tien === 150000 && /người thay không x2/.test(v.gc), 'B7. nhờ quản lý tìm, người thay không x2 → trừ 150.000đ'); }
{ const V = chay({ covers: [thay(12, 5.75, NHO)], phieu: [hp('007', N, 'LHP', true, 115000)] }), k = tim(V.khop, 'tru:12');
  ok(!tim(V.viec, 'tru:12') && k && /HRM đã có phiếu/.test(k.vi), 'B8. HRM đã có phiếu trừ y hệt → không cần làm'); }

// ---- C. bỏ ca (web phạt 200.000đ)
const BO = { reason: 'bo_ca', reason_label: 'Bỏ ca', fine: 200000, shift: 'Tối' };
{ const V = chay({ covers: [cv(13, BO)], ngay: [hn('007', N, 'LHP', 200000)] }), k = tim(V.khop, 'lich:13');
  ok(!V.viec.length && k && /HRM đã tự phạt/.test(k.vi) && k.loai === 'lich' && k.tien === 200000, 'C1. bỏ ca, HRM đã tự phạt (có lịch, không chấm công) → không làm gì'); }
{ const V = chay({ covers: [cv(13, BO)] }), v = tim(V.viec, 'lich:13');
  ok(v && v.loai === 'lich' && v.nguon === 'phat' && v.e === 7 && v.ma === '007' && v.d === N && v.ca === 'Tối' && v.cs === 'LHP' && v.tien === 200000 && V.viec.length === 1, 'C2. bỏ ca, HRM chưa có lịch → thêm lịch');
  ok(v && /Ca tối 17:30 - 23:00/.test(v.gc), 'C3. ghi chú thêm lịch nói đúng hàng ca HRM'); }
{ const V = chay({ covers: [cv(13, BO)], ca: [MA7, MA8, hc('007', N, 'LHP', 'Ca tối', { vao: '17:29', ra: '23:01' })] }), b = tim(V.bo, 'lich:13');
  ok(!V.viec.length && b && /chấm công/.test(b.vi), 'C4. bỏ ca mà HRM có chấm công đúng ca đó → máy bỏ qua, báo anh xem'); }
{ const V = chay({ covers: [cv(13, { ...BO, fine: 100000 })] }), b = tim(V.bo, 'lich:13');
  ok(!V.viec.length && b && /100\.000đ/.test(b.vi), 'C5. web phạt khác 200.000đ → máy không thêm lịch (HRM sẽ phạt 200.000đ), anh tự làm'); }
{ const V = chay({ covers: [cv(13, { ...BO, shift: 'Khác' })] }), b = tim(V.bo, 'lich:13');
  ok(!V.viec.length && b && /hàng ca/.test(b.vi), 'C6. ca không phải Sáng / Chiều / Tối → không có hàng ca HRM, bỏ qua'); }
{ const V = chay({ covers: [cv(13, { ...BO, absent: '6 – Web 6', absent_id: 6 })], rows: [nv(6), nv(8)] }), b = tim(V.bo, 'lich:13');
  ok(!V.viec.length && b && /không có mã 6/.test(b.vi), 'C7. người bỏ ca không có trên HRM → bỏ qua'); }

// ---- D. chia mức HRM tự phạt cho từng ca (cùng người · ngày · chi nhánh)
{ const V = chay({ covers: [cv(13, BO), thay(12, 5.75, NHO)], ngay: [hn('007', N, 'LHP', 200000)] });
  ok(tim(V.khop, 'lich:13') && tim(V.viec, 'tru:12')?.tien === 115000 && !tim(V.viec, 'go:12') && !tim(V.bo, 'go:12'), 'D1. quỹ 200.000đ, có ca bỏ và ca nhờ quản lý tìm cùng ngày → ca bỏ nhận phạt, ca nhờ → phiếu trừ, không gỡ lịch'); }
{ const V = chay({ covers: [cv(13, BO), thay(12, 5.75, NHO)], ngay: [hn('007', N, 'LHP', 400000)] });
  ok(tim(V.khop, 'lich:13') && tim(V.viec, 'tru:12')?.tien === 115000 && tim(V.viec, 'go:12'), 'D2. quỹ 400.000đ → ca bỏ nhận 200.000đ, phần còn lại: ca nhờ quản lý tìm phiếu trừ + gỡ lịch'); }
{ const V = chay({ covers: [cv(13, BO), cv(14, { ...BO, shift: 'Chiều' })], ngay: [hn('007', N, 'LHP', 200000)] });
  ok(tim(V.khop, 'lich:14') && tim(V.viec, 'lich:13') && V.viec.length === 1, 'D3. hai ca bỏ, HRM phạt một ca → ca trước (Chiều) nhận, ca sau (Tối) thêm lịch'); }
{ const V = chay({ covers: [thay(12, 5.75, NHO)], ngay: [hn('007', N, 'LHP', 200000)], W: [w(7, N, 'LHP', 'Chiều', { in: '12:30', out: '17:30', gio: 5 })] }), b = tim(V.bo, 'tru:12');
  ok(!b && tim(V.viec, 'tru:12')?.tien === 115000 && tim(V.viec, 'go:12'), 'D4. cùng ngày có ca đi làm mà HRM không chấm công + ca nhờ quản lý tìm → vẫn phiếu trừ + gỡ lịch ca nghỉ (gỡ ô không có người thì HRM không đổi)'); }
{ const V = chay({ covers: [cv(13, BO)], ngay: [hn('007', N, 'LHP', 200000)], W: [w(7, N, 'LHP', 'Chiều', { in: '12:30', out: '17:30', gio: 5 })] }), b = tim(V.bo, 'lich:13');
  ok(b && /không rõ/.test(b.vi) && !V.viec.length, 'D5. tương tự với ca bỏ: không rõ phạt của ca nào → bỏ qua, báo anh'); }
{ const V = chay({ covers: [thay(12, 5.75, NHO)], ngay: [hn('007', N, 'LHP', 200000)], W: [w(7, N, 'LHP', 'Chiều', { in: '12:30', out: '17:30', gio: 5 })], ca: [MA7, MA8, hc('007', N, 'LHP', 'Ca chiều', { vao: '12:29', ra: '17:31', gio: 5 })] });
  ok(tim(V.viec, 'tru:12')?.tien === 115000 && tim(V.viec, 'go:12'), 'D6. ca đi làm cùng ngày có chấm công trên HRM → phạt là của ca nghỉ: phiếu trừ + gỡ lịch'); }
{ const V = chay({ covers: [thay(12, 5.75, NHO)], ngay: [hn('007', N, 'LHP', 100000)] }), b = tim(V.bo, 'go:12');
  ok(tim(V.viec, 'tru:12')?.tien === 115000 && !tim(V.viec, 'go:12') && b && /không tròn/.test(b.vi), `D7. HRM phạt ngày đó không tròn một mức ca → phiếu trừ như thường, không gỡ lịch, anh xem (${b?.vi})`); }

// ---- E. ngoài tuần, trả ngoài, người anh chấm trực tiếp, chưa có file
{ const V = chay({ covers: [thay(15, 5.75, { date: '2026-11-10' }), thay(16, 5.75, { date: '2026-11-01' })] });
  ok(!V.viec.length && !V.bo.length && !V.khop.length, 'E1. ngày ngoài tuần (thứ Hai tuần sau, Chủ nhật tuần trước) → không có'); }
{ const V = chay({ covers: [thay(11, 5.75)], rows: [nv(7), nv(8, { pay_cash: true })] });
  ok(!V.viec.length && !V.bo.length && !V.khop.length, 'E2. người trả lương tiền mặt → không có'); }
{ const V = chay({ covers: [thay(11, 5.75)], X: { tm_cover: [11] } });
  ok(!V.viec.length && !V.bo.length && !V.khop.length, 'E3. x2 của ca trả tiền mặt → không có'); }
{ const V = chay({ covers: [thay(11, 5.75, { helper: 'NV01 – Web NV01', helper_id: 21 })], rows: [nv(7), nv(21, { code: 'NV01' })], ca: [MA7, hc('NV01', KHAC, 'LHP', 'Ca Sáng')] }), b = tim(V.bo, 'x2:11');
  ok(!V.viec.length && b && /trực tiếp/.test(b.vi), 'E4. người anh chấm trực tiếp trên HRM → máy không sửa, ghi lý do'); }
{ const V = chay({ covers: [thay(11, 5.75), cv(13, BO)], L: null });
  ok(!V.viec.length && V.bo.length === 2 && V.bo.every((b) => /file/.test(b.vi)), 'E5. chưa có file HRM → bỏ qua hết'); }
{ const T2 = '2026-12-28', ca = [hc('007', '2026-12-30', 'LHP', 'Ca Sáng'), hc('008', '2026-12-30', 'LHP', 'Ca Sáng'), hc('008', '2027-01-02', 'LHP', 'Ca Sáng')];
  const V = chay({ tu: T2, ca, covers: [thay(31, 5.75, { date: '2026-12-29' }), thay(32, 5.75, { date: '2027-01-03' }), thay(33, 5.75, { date: '2026-12-27' }), thay(34, 5.75, { date: '2027-01-04' })] });
  ok(tim(V.viec, 'x2:31') && tim(V.viec, 'x2:32') && !tim(V.viec, 'x2:33') && !tim(V.viec, 'x2:34') && V.viec.length === 2, 'E6. (Review Focus 1) tuần 28/12 – 03/01 lấy đủ ngày của cả hai tháng'); }
{ const V = chay({ covers: [cv(13, BO), thay(11, 5.75, { date: '2026-11-03' }), thay(12, 5.75, NHO)] });
  ok(V.viec.map((v) => v.k).join(',') === 'x2:11,x2:12,tru:12,lich:13', 'E7. việc xếp theo ngày, ca, rồi khoá'); }

// ---- F. ổn định sau khi máy đã làm (không được tự xoá việc vừa làm)
{ const V = chay({ covers: [thay(12, 5.75, NHO)], phieu: [hp('007', N, 'LHP', true, 115000, 'Nghỉ … · M5'), hp('008', N, 'LHP', false, 115000, 'x2 … · M4')] });
  ok(!V.viec.length && tim(V.khop, 'tru:12')?.tien === 115000 && tim(V.khop, 'x2:12'), 'F1. phiếu trừ + x2 máy đã lập có trên HRM, HRM đã bỏ phạt → không cần làm, giữ đủ số'); }
{ const V = chay({ covers: [thay(12, 5.75, NHO)], ngay: [hn('007', N, 'LHP', 200000)], phieu: [hp('007', N, 'LHP', true, 115000, 'Nghỉ … · M5')] });
  ok(tim(V.khop, 'tru:12') && tim(V.viec, 'go:12') && !tim(V.viec, 'tru:12'), 'F1b. HRM đã có phiếu trừ mà vẫn tự phạt ca đó → chỉ còn việc gỡ lịch'); }
{ const V = chay({ covers: [cv(13, BO)], ngay: [hn('007', N, 'LHP', 200000)] }), S = [{ id: 6, k: 'lich:13', loai: 'lich', tien: 200000, d: N, cs: 'LHP', ca: 'Tối', trang: 'da_lam' }];   // dòng sổ có ca (Ruling R2: việc lịch so cả ca)
  const R = soVoiSo(V.viec, S, V);
  ok(R.giu.length === 1 && R.giu[0].id === 6 && !R.xoa.length && !R.moi.length, 'F2. lịch máy đã thêm, HRM đã phạt → sổ giữ nguyên, không xoá'); }

// ---- G. so danh sách việc với sổ
{ const V = { viec: [{ k: 'x2:11', loai: 'cong', tien: 115000, d: N, cs: 'LHP' }, { k: 'tru:12', loai: 'tru', tien: 115000, d: N, cs: 'LHP' }, { k: 'lich:13', loai: 'lich', tien: 200000, d: N, cs: 'LHP' }, { k: 'x2:25', loai: 'cong', tien: 1000, d: N, cs: 'LHP' }],
    khop: [{ k: 'x2:21', loai: 'cong', tien: 50000, d: N, cs: 'LHP' }, { k: 'x2:22', loai: 'cong', tien: 50000, d: N, cs: 'LHP' }], bo: [{ k: 'tru:30', nguon: 'tru' }] };
  const so = (id, k, trang, o = {}) => ({ id, k, loai: 'cong', tien: 115000, d: N, cs: 'LHP', trang, ...o });
  const S = [so(1, 'x2:11', 'da_lam'), so(2, 'tru:12', 'da_thay', { loai: 'tru', tien: 100000 }), so(3, 'x2:99', 'cho'), so(4, 'x2:98', 'da_lam'), so(5, 'x2:21', 'da_thay', { tien: 50000 }), so(6, 'x2:22', 'cho', { tien: 50000 }),
    so(7, 'bu:30', 'da_thay', { tien: 85000 }), so(8, 'x2:25', 'cho_xoa', { tien: 1000 }), so(9, 'x2:24', 'loi'), so(10, 'x2:23', 'loi_xoa')];
  const R = soVoiSo(V.viec, S, V), id = (a) => a.map((x) => x.id).sort((a, b) => a - b).join(','), hanh = Object.fromEntries(R.xoa.map((x) => [x.id, x.hanh]));
  ok(id(R.giu) === '1,5,7', 'G1. giữ: trùng khoá + loại + tiền + ngày + quán; việc HRM đã có / máy bỏ qua thì không tự xoá');
  ok(R.giu.find((x) => x.id === 1)?.v?.k === 'x2:11', 'G2. dòng giữ kèm việc tương ứng');
  ok(R.moi.map((v) => v.k).sort().join(',') === 'lich:13,tru:12', 'G3. việc mới: chưa có trong sổ hoặc khác số với sổ (x2:25 Chủ đã Hoàn lại, cùng số → không thành việc mới)');
  ok(id(R.xoa) === '2,3,4,6,9' && hanh[2] === 'cho_xoa' && hanh[3] === 'huy' && hanh[4] === 'cho_xoa' && hanh[6] === 'huy' && hanh[9] === 'cho_xoa', 'G4. xoá: đã làm / đã thấy / lỗi → chờ máy xoá trên HRM; còn chờ → huỷ');
  ok(!R.xoa.find((x) => x.id === 8 || x.id === 10) && !R.giu.find((x) => x.id === 8 || x.id === 10), 'G5. dòng đang chờ xoá / xoá lỗi: để nguyên'); }
{ const v = { k: 'x2:25', loai: 'cong', tien: 1000, d: N, cs: 'LHP' }, so = (id, trang, o = {}) => ({ id, k: 'x2:25', loai: 'cong', tien: 1000, d: N, cs: 'LHP', trang, ...o });
  for (const t of ['cho_xoa', 'da_hoan', 'loi_xoa']) ok(!soVoiSo([v], [so(8, t)], { khop: [], bo: [] }).moi.length, `G6. việc Chủ đã Hoàn lại (sổ "${t}", cùng số): không thành việc mới — máy không tự lập lại, Đồng ý không gửi lại`);
  ok(soVoiSo([{ ...v, tien: 2000 }], [so(8, 'da_hoan')], { khop: [], bo: [] }).moi.length === 1 && soVoiSo([v], [so(8, 'huy')], { khop: [], bo: [] }).moi.length === 1, 'G7. số đã đổi sau khi Hoàn lại (hoặc dòng sổ đã huỷ): là việc mới'); }
{ const kh = { k: 'x2:21', loai: 'cong', tien: 50000, d: N, cs: 'LHP' }, R = soVoiSo([], [{ id: 5, k: 'x2:21', loai: 'cong', tien: 50000, d: N, cs: 'LHP', trang: 'loi' }], { khop: [kh], bo: [] });
  ok(R.giu.map((x) => x.id).join(',') === '5' && !R.xoa.length && !R.moi.length, 'G8. (rà soát C2) dòng lỗi mà HRM đã có đúng việc đó (máy lập rồi mới báo lỗi) → giữ, không cho máy xoá phiếu đúng'); }
{ const R = soVoiSo([], [{ id: 7, k: 'bu:30', loai: 'cong', tien: 85000, d: N, cs: 'LHP', trang: 'cho' }, { id: 8, k: 'tru:31', loai: 'tru', tien: 115000, d: N, cs: 'LHP', trang: 'da_lam' }], { khop: [], bo: [{ k: 'tru:30', nguon: 'tru' }, { k: 'tru:31', nguon: 'tru' }] });
  ok(R.xoa.map((x) => `${x.id}:${x.hanh}`).join(',') === '7:huy' && R.giu.map((x) => x.id).join(',') === '8', 'G9. (rà soát M1) việc chờ mà nay máy bỏ qua → huỷ (chưa làm gì trên HRM); việc đã làm thì giữ (anh quyết)'); }

// ---- H. file nạp phiếu
{ const r = (id, loai, cs, tien, o = {}) => ({ id, loai, cs, ma: '008', ten: 'Hrm 008', d: N, tien, gc: 'x2 5,75 giờ ca Sáng 05/11', trang: 'cho', ...o });
  const F = fileMay([r(7, 'cong', 'LHP', 115000), r(8, 'tru', 'LHP', 50000, { ma: '007', ten: 'Hrm 007', gc: 'Trừ thêm' }), r(9, 'cong', 'HS', 1000), r(10, 'cong', 'LHP', 2000), r(11, 'lich', 'LHP', 200000)]);
  ok(F.length === 3 && F.map((f) => `${f.loai}|${f.cs}|${f.n}|${f.ids.join('+')}`).join(',') === 'cong|LHP|2|7+10,cong|HS|1|9,tru|LHP|1|8', 'H1. mỗi (cộng / trừ × chi nhánh) một file, bỏ dòng lịch');
  const c = F[0];
  ok(JSON.stringify(c.bang[0]) === JSON.stringify(['Mã NV', 'Email NV', 'Họ tên NV', 'Cộng tiền cho', 'Ngày cộng', 'Kỳ lương từ ngày', 'Kỳ lương đến ngày', 'Loại giá trị', 'Giá trị', 'Ghi chú']) && c.bang.length === 3, 'H2. cột như mẫu "Thêm từ Excel" của HRM');
  ok(JSON.stringify(c.bang[1]) === JSON.stringify(['008', '', 'Hrm 008', 'Ngày cụ thể', '05/11/2026', '01/11/2026', '30/11/2026', 'Cộng tiền', 115000, 'x2 5,75 giờ ca Sáng 05/11 · M7']), 'H3. dòng phiếu: ngày, kỳ lương cả tháng, ghi chú có mã sổ');
  ok(F[2].bang[0][3] === 'Trừ tiền cho' && F[2].bang[1][7] === 'Trừ tiền' && F[2].bang[1][9] === 'Trừ thêm · M8' && /Milano coffee LHP/.test(F[2].ten) && /tru/.test(F[2].ten), 'H4. file phiếu trừ');
  // HRM từ chối dòng không có email ("Email NV không được để trống" — thử thật 16/12): tiện ích đọc Danh sách nhân viên HRM → web điền email + họ tên + mã như HRM ghi
  const G = ganEmail([r(7, 'cong', 'LHP', 115000, { ma: '8' }), r(8, 'tru', 'LHP', 50000, { ma: '007', ten: 'Web 007' }), r(9, 'cong', 'LHP', 1000, { ma: '9', ten: 'Web 9' }), r(10, 'cong', 'LHP', 2000, { ma: '008' })],
    { '008': { ma: '008', email: ' a8@vi.du ', ten: 'Hrm Tám' }, 7: { ma: '007', email: 'khong-phai-email', ten: 'Hrm Bảy' } });
  ok(G.dong[0].email === 'a8@vi.du' && G.dong[0].ten === 'Hrm Tám' && G.dong[0].ma === '008' && G.dong[3].email === 'a8@vi.du', 'H5. ganEmail: điền email + họ tên + mã như HRM ghi (mã 8 ↔ 008)');
  ok(JSON.stringify(G.thieu) === JSON.stringify(['007', '9']) && !G.dong[1].email && G.dong[1].ten === 'Web 007' && G.dong[2].ma === '9', 'H6. ganEmail: email sai dạng / mã không có trên HRM → thiếu (mỗi mã một lần), dòng giữ nguyên');
  const F2 = fileMay(G.dong.slice(0, 1));
  ok(F2[0].bang[1][0] === '008' && F2[0].bang[1][1] === 'a8@vi.du' && F2[0].bang[1][2] === 'Hrm Tám', 'H7. file phiếu có cột Email NV + Họ tên NV như HRM');
  ok(ganEmail([], null).thieu.length === 0 && ganEmail([r(7, 'cong', 'LHP', 1)], null).thieu[0] === '008', 'H8. ganEmail: không có danh sách → mọi mã thiếu'); }

// ---- I. thấy trên HRM sau khi lấy file mới
{ const L = file([MA7, MA8], [], [hp('008', N, 'LHP', false, 115000, 'x2 … · M7'), hp('008', N, 'LHP', false, 1000, 'x2 … · M9'), hp('007', N, 'LHP', true, 5000, 'tay · M13'), hp('007', N, 'LHP', true, 6000, 'ghi M10')]);
  const so = (id, loai, trang, k = `x2:${id}`) => ({ id, k, loai, trang });
  const S = [so(7, 'cong', 'da_lam'), so(9, 'cong', 'loi'), so(10, 'tru', 'da_lam'), so(11, 'lich', 'da_lam', 'lich:13'), so(12, 'lich', 'loi', 'lich:14'), so(13, 'tru', 'da_thay'), so(14, 'lich', 'da_lam', 'lich:15')];
  const ids = thayTren(L, S, [{ k: 'lich:13', nguon: 'phat', vi: 'HRM đã tự phạt 200.000đ' }, { k: 'lich:15', nguon: 'phat', vi: 'HRM chưa có' }].slice(0, 1));
  ok(ids.slice().sort((a, b) => a - b).join(',') === '7,9,11', 'I1. (Review Focus 5) phiếu thấy mã sổ ở cuối ghi chú (cả dòng lỗi); lịch thấy HRM đã tự phạt ca đó; dòng đã thấy thì thôi');
  ok(thayTren(L, [so(7, 'tru', 'da_lam')], []).length === 0, 'I2. mã sổ đúng mà khác cộng / trừ → không nhận');
  const kh = [{ k: 'lich:13', nguon: 'phat' }, { k: 'lich:14', nguon: 'phat' }];
  ok(thayTren(L, [so(7, 'cong', 'cho'), so(11, 'lich', 'cho', 'lich:13'), { ...so(12, 'lich', 'cho', 'lich:14'), thu_lan: 1 }, so(10, 'tru', 'cho_xoa')], kh).slice().sort((a, b) => a - b).join(',') === '7,12',
    'I3. (rà soát C2 / I4) dòng còn "chờ" mà file đã có phiếu mang mã sổ (máy lập rồi báo web hỏng) → đã thấy; lịch chờ chỉ khi máy đã thử thêm (thu_lan) và HRM đã phạt'); }

// ---- J. Bảng lương theo ngày: phiếu của tuần đang chốt do máy lo (mayLo — spec ý 8, Review Focus 4)
{ const may = ({ rows = [nv(7), nv(8)], covers = [], X = {}, W = [], ca = [MA7, MA8], ngay = [], phieu = [], tuanChot = [TU], so = [], khoa = false, L } = {}) => {
    const D = { rows, covers }, LL = L === undefined ? file(ca, ngay, phieu) : L, P = phieuHrm(D, X), { T, hrmLe } = phieuTrangThai(P, LL);
    const B = bangLuongNgay({ W, L: LL, D, P, T, thang: '' });
    return mayLo({ P, T, hrmLe, L: LL, B, tuanChot, so, khoa }); };
  const CO = [thay(12, 5.75, NHO), cv(13, { ...BO, absent_id: 8, absent: '8 – Web 8' })];   // 8 làm thay 7 (x2, nhờ quản lý tìm) ca Sáng · 8 bỏ ca Tối
  const V0 = chay({ covers: CO });   // dòng sổ mặc định cùng số với việc (tiền, quán) — dòng chờ khác số thì máy không làm
  const dso = (id, k, trang, o = {}) => ({ id, k, tu: TU, loai: k.startsWith('lich') ? 'lich' : k.startsWith('tru') ? 'tru' : 'cong', ngay: N, cs: 'LHP', tien: tim(V0.viec, k)?.tien ?? 0, trang, lam_luc: '2026-11-06 08:41:00', ...o });
  { const M = may({ covers: CO }), x = M.get('x2:12'), t = M.get('tru:12'), l = M.get('phat:13');
    ok(x && !x.giu && x.lop === 'cho' && x.chu === 'Máy sẽ lập khi anh tích ở dòng Máy sửa HRM ↓' && t && !t.giu && t.chu === 'Máy sẽ lập khi anh tích ở dòng Máy sửa HRM ↓', 'J1. tuần đang chốt, chưa Đồng ý: phiếu x2 và phiếu trừ "Máy sẽ lập khi anh tích ở dòng Máy sửa HRM ↓", không giữ ô tích');
    ok(l && !l.giu && l.lop === 'cho' && l.chu === 'Máy sẽ thêm lịch khi anh tích ở dòng Máy sửa HRM ↓' && M.size === 3, 'J2. bỏ ca HRM chưa có lịch: "Máy sẽ thêm lịch khi anh tích ở dòng Máy sửa HRM ↓"'); }
  ok(may({ covers: CO, tuanChot: [] }).size === 0 && may({ covers: CO, tuanChot: ['2026-11-09'] }).size === 0, 'J3. tuần chưa chốt / ngày ngoài tuần đang chốt → không có gì (trang giữ ô "đồng ý lập" như cũ)');
  { const t = may({ covers: [thay(12, 5.75, NHO)], ngay: [hn('007', N, 'LHP', 200000)] }).get('tru:12');
    ok(t && !t.giu && t.chu === 'Máy sẽ lập khi anh tích ở dòng Máy sửa HRM ↓', 'J4. HRM đã tự phạt ca nghỉ nhờ quản lý tìm: máy lập phiếu trừ (kèm gỡ lịch) — chữ như phiếu thường'); }
  { const t = may({ covers: [thay(12, 10, NHO)], ngay: [hn('007', N, 'LHP', 200000)] }).get('tru:12');
    ok(t && !t.giu && t.lop === 'cho' && t.chu === 'Máy sẽ lập khi anh tích ở dòng Máy sửa HRM ↓', 'J5. HRM phạt đúng bằng tiền trừ → vẫn lập phiếu trừ (máy gỡ lịch, HRM bỏ phạt)'); }
  { const x = may({ covers: [thay(11, 5.75, { helper: '9 – Web 9', helper_id: 9 })], rows: [nv(7), nv(9)] }).get('x2:11');
    ok(x && x.giu === true && x.lop === 'do' && /^Máy bỏ qua: không có mã 9/.test(x.chu), 'J6. máy bỏ qua (không có mã trên HRM) → giữ ô "đồng ý lập", ghi lý do'); }
  { const so = [dso(701, 'x2:12', 'da_lam', { loai: 'cong' }), dso(702, 'tru:12', 'da_thay'), dso(703, 'lich:13', 'da_thay')], M = may({ covers: CO, so });
    ok(M.get('x2:12')?.chu === '✓ Máy đã lập trên HRM 06/11 08:41' && M.get('x2:12').lop === 'ok' && !M.get('x2:12').giu, 'J7. sổ "đã làm": "✓ Máy đã lập trên HRM dd/mm hh:mm"');
    ok(M.get('tru:12')?.chu === '✓ Máy đã lập trên HRM 06/11 08:41 · đã thấy trên HRM' && M.get('phat:13')?.chu === '✓ Máy đã thêm lịch 06/11 08:41 · HRM đã phạt 200.000đ', 'J8. sổ "đã thấy": phiếu "· đã thấy trên HRM", lịch "· HRM đã phạt 200.000đ"'); }
  { const M = may({ covers: CO, so: [dso(701, 'x2:12', 'loi', { loai: 'cong', loi: 'HRM báo 0 dòng hợp lệ' }), dso(702, 'tru:12', 'cho'), dso(703, 'lich:13', 'cho_xoa')] });
    ok(M.get('x2:12')?.lop === 'do' && M.get('x2:12').chu === 'Máy lỗi: HRM báo 0 dòng hợp lệ — xem dòng Máy sửa HRM', 'J9. sổ lỗi: đỏ, ghi lỗi');
    ok(M.get('tru:12')?.chu === 'Anh đã cho máy làm — máy sẽ lập trong lượt tới' && M.get('phat:13')?.chu === 'Anh đã Hoàn lại — máy sẽ gỡ lịch trên HRM', 'J10. sổ chờ: đã Đồng ý chờ máy · đã Hoàn lại chờ máy gỡ'); }
  { const M = may({ covers: CO, so: [dso(702, 'tru:12', 'da_hoan', { xoa_luc: '2026-11-07 10:05:00' }), dso(701, 'x2:12', 'loi_xoa', { loai: 'cong', loi: 'không thấy phiếu' })] });
    ok(M.get('tru:12')?.chu === 'Đã hoàn lại 07/11 10:05 — máy đã xoá phiếu trên HRM, không làm lại; cần lập thì tích như cũ' && M.get('tru:12').giu === true && M.get('x2:12')?.chu === 'Máy lỗi khi xoá phiếu: không thấy phiếu' && M.get('x2:12').lop === 'do' && !M.get('x2:12').giu, 'J11. sổ đã hoàn lại: máy không làm lại → trả ô "đồng ý lập" (anh tự lập như cũ) · xoá lỗi: đỏ, không ô tích'); }
  { const M = may({ covers: [thay(12, 5.75, NHO)], ngay: [hn('007', N, 'LHP', 200000)], so: [dso(704, 'bu:12', 'da_lam', { loai: 'cong', tien: 85000 })] });
    ok(M.get('tru:12')?.chu === '✓ Máy đã lập phiếu cộng chênh 85.000đ trên HRM 06/11 08:41', 'J12. sổ phiếu chênh: chữ ở phiếu trừ nói rõ phiếu cộng chênh'); }
  { const M = may({ covers: CO, so: [dso(701, 'x2:12', 'huy', { loai: 'cong' }), dso(702, 'x2:12', 'da_hoan', { loai: 'cong', xoa_luc: '2026-11-06 10:00:00' }), dso(705, 'x2:12', 'da_lam', { loai: 'cong', lam_luc: '2026-11-07 09:00:00' }), dso(706, 'x2:12', 'huy', { loai: 'cong', lam_luc: '2026-11-08 09:00:00' })] });
    ok(M.get('x2:12')?.chu === '✓ Máy đã lập trên HRM 07/11 09:00', 'J13. nhiều dòng sổ cùng phiếu: lấy dòng mới nhất, bỏ dòng huỷ'); }
  { const M = may({ covers: CO, khoa: true }), M2 = may({ covers: CO, khoa: true, so: [dso(701, 'x2:12', 'da_lam', { loai: 'cong' })] });
    ok(M.get('x2:12')?.giu === true && /Chốt tháng — máy không sửa/.test(M.get('x2:12').chu) && M2.get('x2:12')?.chu === '✓ Máy đã lập trên HRM 06/11 08:41' && !M2.get('x2:12').giu, 'J14. tháng đã Chốt tháng: chưa có sổ → giữ ô tích (máy không sửa); đã có sổ → chữ sổ'); }
  { const M = may({ covers: [thay(12, 5.75, NHO)], X: { tm_cover: [] }, rows: [nv(7), nv(8, { pay_cash: true })] });
    ok(!M.has('x2:12'), 'J15. người trả tiền mặt: không có trong Map (không lập phiếu HRM)'); }
  { const M = may({ covers: CO, tuanChot: [], so: [dso(701, 'x2:12', 'da_lam', { loai: 'cong' })] });
    ok(M.get('x2:12')?.chu === '✓ Máy đã lập trên HRM 06/11 08:41' && !M.get('x2:12').giu && !M.has('tru:12') && !M.has('phat:13'), 'J16. tuần đã mở lại (không còn chốt) mà máy đã lập trên HRM: vẫn ghi chữ sổ, không trả ô tích; phiếu khác như cũ'); }
  { const x = may({ covers: CO, tuanChot: [], so: [dso(701, 'x2:12', 'cho')] }).get('x2:12');
    ok(x && x.giu === true && x.lop === 'do' && /tuần đã mở lại/.test(x.chu), 'J17. (rà soát I5) đã Đồng ý mà tuần mở lại, chưa chốt lại: máy không lập → trả ô "đồng ý lập" (không để phiếu lọt khỏi file cuối tháng)'); }
  { const M = may({ covers: CO, so: [dso(701, 'x2:12', 'cho', { tien: 1 }), dso(702, 'tru:12', 'cho')] });
    ok(M.get('x2:12')?.giu === true && /số liệu đã đổi/.test(M.get('x2:12').chu) && M.get('tru:12')?.giu === false && M.get('tru:12').chu === 'Anh đã cho máy làm — máy sẽ lập trong lượt tới', 'J18. (rà soát M1) đã Đồng ý mà số liệu đã đổi (máy không làm): trả ô tích, ghi rõ; còn đúng số thì chờ máy như cũ'); }
  { const x = may({ covers: CO, so: [dso(701, 'x2:12', 'loi', { loai: 'cong', loi: 'HRM báo 0 dòng hợp lệ' })] }).get('x2:12');
    ok(x && x.giu === true && x.lop === 'do', 'J19. (rà soát I5) máy lỗi: trả ô "đồng ý lập" (phiếu HRM đã có thì file tự bỏ như cũ)'); } }

// K. (rà soát I2) file HRM đủ mới cho tuần: máy đã Tính lại lương SAU ngày cuối của tuần trong tháng đó, rồi lấy file sau lần tính lại (nhật ký máy)
{ const T = '2026-11-30', nk = (tinh, lay) => ({ tinh, lay });   // tuần 30/11 – 06/12: phần tháng 11 hết sau 30/11, phần tháng 12 hết sau 06/12
  ok(fileCu({ '2026-11': nk('2026-12-01 08:31:00', '2026-12-01 08:33:00'), '2026-12': nk('2026-12-07 08:31:00', '2026-12-07 08:33:00') }, T, ['2026-11', '2026-12']).length === 0, 'K1. tính lại + lấy file sau khi hết tuần (từng tháng) → đủ mới');
  ok(fileCu({ '2026-12': nk('2026-12-06 23:59:00', '2026-12-07 08:33:00') }, T, ['2026-12']).join() === '2026-12', 'K2. tính lại trước khi hết tuần → chưa đủ mới');
  ok(fileCu({ '2026-12': nk('2026-12-07 08:31:00', '2026-12-07 08:30:00') }, T, ['2026-12']).join() === '2026-12', 'K3. lấy file trước lần tính lại → chưa đủ mới');
  ok(fileCu({ '2026-12': nk(null, '2026-12-08 08:30:00') }, T, ['2026-12']).join() === '2026-12', 'K4. chưa từng tính lại → chưa đủ mới');
  ok(fileCu({}, T, ['2026-11']).join() === '2026-11' && fileCu(null, T, ['2026-12']).join() === '2026-12', 'K5. tháng chưa có nhật ký → chưa đủ mới');
  ok(fileCu({ '2026-11': nk('2026-12-01 00:00:00', '2026-12-01 00:01:00') }, T, ['2026-11']).length === 0, 'K6. tháng 11 của tuần vắt tháng: tính lại từ đầu 01/12 là đủ (không chờ hết 06/12 — lượt 08:30 chỉ lấy tháng trước tới ngày 5)');
  ok(fileCu({ '2026-12': nk('2027-01-04 08:31:00', '2027-01-04 08:32:00') }, '2026-12-28', ['2026-12']).length === 0 && fileCu({ '2026-12': nk('2026-12-31 23:00:00', '2027-01-01 08:32:00') }, '2026-12-28', ['2026-12']).join() === '2026-12', 'K7. qua năm: tháng 12 của tuần 28/12 hết sau 31/12');
  ok(fileCu({ '2026-12': nk('2026-12-08 08:31:00', '2026-12-08 08:32:00') }, '2026-12-07', []).length === 0, 'K8. không có tháng cần → không chờ'); }

// ---- L. 16/12 lịch sử trước → sau (anh Tiến: "nên có cột lịch sử để biết là hrm đã sửa gì so với chưa sửa")
{ const L = file([hc('007', N, 'LHP', 'Ca Sáng')], [hn('007', N, 'LHP', 200000), hn('008', N, 'ĐK', 0)]);
  const a = anhHrm(L.ngayTien, { ma: '7', d: N, cs: 'LHP' }), b = anhHrm(L.ngayTien, { ma: '007', d: N, cs: 'ĐK' }), c = anhHrm(null, { ma: '7', d: N, cs: 'LHP' });
  ok(a && a.phat === 200000 && a.cong === 0 && a.tru === 0 && a.thuc === 0 && Object.keys(a).sort().join() === 'cong,gio,luong,pc,phat,thuc,tru',
    `L1. số HRM của người · ngày · chi nhánh lúc anh cho máy làm (mã 7 = 007, tên chi nhánh HRM) (${JSON.stringify(a)})`);
  ok(b && Object.values(b).every((v) => v === 0) && c === null && anhHrm(L.ngayTien, null) === null, 'L2. chi nhánh không có dòng → toàn 0; chưa có file / file cũ → null');
  const d = doiHrm({ cong: 0, tru: 0, phat: 200000, gio: 0, luong: 0, pc: 0, thuc: -200000 }, { cong: 50000, tru: 0, phat: 200000, gio: 0, luong: 0, pc: 0, thuc: -150000 });
  ok(d.length === 2 && d[0].k === 'cong' && d[0].t === 'phiếu cộng' && d[0].a === 0 && d[0].b === 50000 && d[1].k === 'thuc' && d[1].a === -200000 && d[1].b === -150000,
    `L3. chỉ các trường đổi, theo thứ tự cộng · trừ · phạt · giờ · lương · phụ cấp · thực nhận (${JSON.stringify(d)})`);
  ok(doiHrm(null, a).length === 0 && doiHrm(a, null).length === 0 && doiHrm(a, { ...a }).length === 0, 'L4. thiếu số trước / sau hoặc không đổi → không có dòng đổi'); }

// ---- M. bù giờ quên chấm công (bước 2, anh Tiến chốt 17/12/2026): HRM có đúng một giờ → máy điền giờ còn thiếu theo phiếu ca web, giữ phạt quên chấm
{ const gioV = (V) => V.viec.filter((v) => v.loai === 'gio'), boG = (V) => V.bo.filter((b) => b.nguon === 'quen');
  const sang = (o = {}, x = {}) => chay({ W: [{ ...w(7, N, 'LHP', 'Sáng', { in: '06:45', out: '12:35', r: 901, ...o }), ...x }], ca: [hc('007', N, 'LHP', 'Ca Sáng', { vao: '06:55', ra: '' }), MA8] });
  { const V = sang(), v = tim(V.viec, 'gio:901:7');
    ok(gioV(V).length === 1 && v && v.loai === 'gio' && v.nguon === 'quen' && v.tien === 20000 && v.e === 7 && v.ma === '007' && v.ten === 'Hrm 007' && v.d === N && v.ca === 'Sáng' && v.cs === 'LHP', 'M1. HRM có giờ vào, thiếu giờ ra → một việc bù giờ ra');
    ok(v && JSON.stringify(v.gio) === JSON.stringify({ ben: 'ra', gio: '12:35', cu: '06:55', ca_hrm: 'Ca Sáng', tg: '06:45 - 12:30' }), `M1b. giờ bù = giờ ra phiếu ca web, giữ giờ HRM đang có (${JSON.stringify(v?.gio)})`);
    ok(v && v.gc === 'HRM có giờ vào 06:55, thiếu giờ ra → điền 12:35 theo phiếu ca web, giữ phạt quên chấm ra 20.000đ', `M1c. ghi chú (${v?.gc})`);
    ok(PHAT_QUEN_HRM === 20000 && !boG(V).length, 'M1d. mức phạt quên chấm HRM giữ 20.000đ, không có dòng bỏ qua'); }
  { const V = chay({ W: [w(7, N, 'LHP', 'Sáng', { in: '06:45', out: '12:35', r: 901 })], ca: [hc('007', N, 'LHP', 'Ca Sáng', { vao: '', ra: '12:31' }), MA8] }), v = tim(V.viec, 'gio:901:7');
    ok(v && v.gio.ben === 'vao' && v.gio.gio === '06:45' && v.gio.cu === '12:31' && v.gc === 'HRM có giờ ra 12:31, thiếu giờ vào → điền 06:45 theo phiếu ca web, giữ phạt quên chấm vào 20.000đ', `M2. HRM có giờ ra, thiếu giờ vào → bù giờ vào (${v?.gc})`); }
  { const W = [w(7, N, 'LHP', 'Sáng', { out: '12:35', r: 901 })];
    const A = chay({ W, ca: [hc('007', N, 'LHP', 'Ca Sáng', { vao: '06:55', ra: '12:31' }), MA8] }), B = chay({ W, ca: [hc('007', N, 'LHP', 'Ca Sáng', { vao: '', ra: '' }), MA8] });
    ok(!gioV(A).length && !boG(A).length && !gioV(B).length && !boG(B).length, 'M3. HRM đủ hai giờ / thiếu cả hai giờ → không bù (thiếu cả hai để đỏ cho kế toán)'); }
  { const V = chay({ rows: [nv(21, { code: 'NV01' }), nv(8)], W: [{ ...w(21, N, 'LHP', 'Sáng', { out: '12:35', r: 921 }), code: 'NV01' }], ca: [hc('NV01', N, 'LHP', 'Ca Sáng', { vao: '06:55', ra: '' }), MA8] });
    ok(!gioV(V).length && !boG(V).length, 'M4. người anh chấm trực tiếp trên HRM (NV01) → máy không bù, không báo'); }
  { const V = sang({}, { tm: true, cash: 100000 }), b = tim(V.bo, 'gio:901:7');
    ok(!gioV(V).length && b && b.nguon === 'quen' && /tiền mặt/.test(b.vi) && b.e === 7 && b.ma === '007' && b.d === N && b.ca === 'Sáng' && b.cs === 'LHP', `M5. ca trả tiền mặt ngoài HRM → máy không bù (HRM sẽ trả lương ca này lần nữa), ghi lý do (${b?.vi})`); }
  { const V = sang({ out: '' }), b = tim(V.bo, 'gio:901:7');
    ok(!gioV(V).length && b && /chưa có giờ ra/.test(b.vi), `M6. phiếu ca web chưa có giờ ra → bỏ qua, ghi lý do (${b?.vi})`); }
  { const V = sang({ out: '06:50' }), b = tim(V.bo, 'gio:901:7');
    ok(!gioV(V).length && b && /không sau/.test(b.vi), `M7. giờ ra phiếu ca web không sau giờ vào HRM → bỏ qua (${b?.vi})`);
    const V2 = chay({ W: [w(7, N, 'LHP', 'Sáng', { in: '12:40', out: '12:50', r: 901 })], ca: [hc('007', N, 'LHP', 'Ca Sáng', { vao: '', ra: '12:31' }), MA8] }), b2 = tim(V2.bo, 'gio:901:7');
    ok(!gioV(V2).length && b2 && /không trước/.test(b2.vi), `M7b. giờ vào phiếu ca web không trước giờ ra HRM → bỏ qua (${b2?.vi})`); }
  { const ps = chay({ W: [w(7, N, 'LHP', 'Sáng', { out: '12:35', r: 901 })], ca: [hc('007', N, 'LHP', 'Ca Sáng', { vao: '06:55', ra: '', loai: 'Ca phát sinh', tg: '' }), MA8] }), b = tim(ps.bo, 'gio:901:7');
    const kl = chay({ W: [w(7, N, 'LHP', 'Sáng', { out: '12:35', r: 901 })], ca: [hc('007', N, 'LHP', 'Ca Sáng', { vao: '06:55', ra: '', tg: '' }), MA8] }), b2 = tim(kl.bo, 'gio:901:7');
    ok(!gioV(ps).length && b && /lịch/.test(b.vi) && !gioV(kl).length && b2 && /lịch/.test(b2.vi), `M8. ca phát sinh / ca không có lịch trên HRM → máy không bù (${b?.vi} | ${b2?.vi})`); }
  { const ft = (vao, ra, wc, wt) => chay({ W: [w(7, N, 'LHP', 'Chiều', { in: '15:00', out: '17:30', r: 911, ...wc }), w(7, N, 'LHP', 'Tối', { in: '17:30', out: '23:05', r: 912, ...wt })],
      ca: [hc('007', N, 'LHP', 'Full time', { vao, ra, tg: '15:00 - 23:00' }), MA8] });
    const V = ft('14:58', ''), v = tim(V.viec, 'gio:912:7');
    ok(gioV(V).length === 1 && v && v.gio.ben === 'ra' && v.gio.gio === '23:05' && v.gio.cu === '14:58' && v.ca === 'Tối' && v.cs === 'LHP' && v.gio.ca_hrm === 'Full time' && v.gio.tg === '15:00 - 23:00' && !boG(V).length,
      `M9. ca dài (Full time) phủ hai ca web → một việc, giờ ra = giờ ra ca web cuối (${JSON.stringify(V.viec)})`);
    const V2 = ft('', '23:02'), v2 = tim(V2.viec, 'gio:911:7');
    ok(gioV(V2).length === 1 && v2 && v2.gio.ben === 'vao' && v2.gio.gio === '15:00' && v2.ca === 'Chiều', 'M9b. ca dài thiếu giờ vào → giờ vào ca web đầu');
    const V3 = ft('14:58', '', {}, { out: '' }), b3 = tim(V3.bo, 'gio:912:7');
    ok(!gioV(V3).length && b3 && /chưa có giờ ra/.test(b3.vi), `M9c. ca dài: một ca web trong nhóm chưa có giờ ra → bỏ qua cả nhóm (không lấy giờ ra ca trước) (${JSON.stringify(V3.bo)})`);
    const V4 = chay({ W: [w(7, N, 'LHP', 'Tối', { in: '17:30', out: '23:05', r: 905 }), w(7, N, 'LHP', 'Chiều', { in: '15:00', out: '17:30', r: 906 })], ca: [hc('007', N, 'LHP', 'Full time', { vao: '14:58', ra: '', tg: '15:00 - 23:00' }), MA8] });
    ok(gioV(V4).length === 1 && tim(V4.viec, 'gio:905:7')?.gio.gio === '23:05', `M9d. ca dài, phiếu ca tối tạo trước phiếu ca chiều → vẫn lấy giờ ra ca tối (${JSON.stringify(V4.viec.map((v) => [v.k, v.gio?.gio]))})`); }
  { const v = { k: 'gio:901:7', loai: 'gio', tien: 20000, d: N, cs: 'LHP', gio: { ben: 'ra', gio: '12:35', cu: '06:55' } };
    ok(cungViec(v, { ...v, gio: { ...v.gio } }) && !cungViec(v, { ...v, gio: { ...v.gio, gio: '12:40' } }) && !cungViec(v, { ...v, gio: { ...v.gio, ben: 'vao' } }) && !cungViec(v, { ...v, gio: null }),
      'M10. (Review Focus 4) việc bù giờ cùng số khi cùng giờ, cùng bên — phiếu ca web sửa giờ sau khi Đồng ý thì máy không làm');
    const x = { k: 'x2:1', loai: 'cong', tien: 1000, d: N, cs: 'LHP' };
    ok(cungViec(x, { ...x }) && cungViec(x, { ...x, gio: { gio: '1' } }) && !cungViec(x, { ...x, tien: 2 }), 'M10b. việc khác (x2, trừ, lịch) so như cũ');
    const vc = { ...v, gio: { ...v.gio, ca_hrm: 'Ca Sáng' } };
    ok(cungViec(vc, { ...vc, gio: { ...vc.gio } }) && !cungViec(vc, { ...vc, gio: { ...vc.gio, cu: '06:50' } }) && !cungViec(vc, { ...vc, gio: { ...vc.gio, ca_hrm: 'Ca Chiều' } }),
      'M10c. (rà soát cuối I2) giờ HRM đang có / tên ca HRM đổi sau khi Đồng ý → không cùng số (máy không làm, anh Đồng ý lại)');
    const dai = 'Ca ' + 'x'.repeat(120), vd = { ...v, gio: { ...v.gio, ca_hrm: dai } };
    ok(cungViec(vd, { ...vd, gio: { ...vd.gio, ca_hrm: dai.slice(0, 100) } }), 'M10d. tên ca HRM dài quá 100 chữ (máy chủ cắt còn 100) → vẫn cùng số'); }
  { const g = { ben: 'ra', gio: '12:35', cu: '06:55' }, v = { k: 'gio:901:7', loai: 'gio', nguon: 'quen', tien: 20000, d: N, cs: 'LHP', gio: g };
    const so = (id, trang, o = {}) => ({ id, k: 'gio:901:7', loai: 'gio', tien: 20000, d: N, cs: 'LHP', gio: { ...g }, trang, ...o }), RONG = { khop: [], bo: [] };
    const R1 = soVoiSo([], [so(1, 'da_lam'), so(2, 'loi', { k: 'gio:902:7' }), so(3, 'da_thay', { k: 'gio:903:7' })], RONG);
    ok(R1.giu.map((x) => x.id).join() === '1,2,3' && !R1.xoa.length && !R1.moi.length, 'M11. (Review Focus 5) bù giờ đã làm / lỗi / đã thấy mà web không còn việc (HRM đã đủ giờ) → giữ nguyên, không đề nghị gỡ');
    const R2 = soVoiSo([], [so(1, 'cho')], RONG);
    ok(R2.xoa.length === 1 && R2.xoa[0].hanh === 'huy' && !R2.giu.length, 'M11b. bù giờ còn chờ mà không còn việc → huỷ (máy chưa đụng HRM)');
    const R3 = soVoiSo([{ ...v, gio: { ...g, gio: '12:40' } }], [so(1, 'da_lam')], RONG);
    ok(R3.giu.length === 1 && !R3.moi.length && !R3.xoa.length, 'M11c. đã bù giờ mà phiếu ca web nay giờ khác → giữ, không lập việc mới (sai thì sửa tay trên HRM)');
    const R4 = soVoiSo([{ ...v, gio: { ...g, gio: '12:40' } }], [so(1, 'cho')], RONG);
    ok(R4.xoa.length === 1 && R4.xoa[0].hanh === 'huy' && R4.moi.length === 1 && R4.moi[0].gio.gio === '12:40', 'M11d. còn chờ mà giờ web đã đổi → huỷ dòng cũ, việc mới theo giờ mới');
    const R5 = soVoiSo([v], [so(1, 'cho')], RONG);
    ok(R5.giu.length === 1 && !R5.moi.length && !R5.xoa.length, 'M11e. còn chờ, cùng giờ → giữ');
    const R6 = soVoiSo([], [so(1, 'loi')], { khop: [], bo: [{ k: 'gio:901:7', nguon: 'quen' }] });
    ok(R6.giu.length === 1 && !R6.xoa.length, 'M11f. bù giờ lỗi mà nay máy bỏ qua → giữ (anh xem)');
    const R7 = soVoiSo([v], [so(1, 'cho', { gio: { ...g, cu: '06:50' } })], RONG);
    ok(R7.xoa.length === 1 && R7.xoa[0].hanh === 'huy' && R7.moi.length === 1 && R7.moi[0].gio.cu === '06:55',
      'M11g. (rà soát cuối I2) còn chờ mà giờ HRM đang có đã đổi (người sửa tay trên HRM) → huỷ dòng cũ, việc mới theo giờ HRM mới'); }
  // M12 (rà soát cuối I1): anh đã bấm ở bảng lương theo ngày rằng HRM đúng → máy không bù (bù giờ không Hoàn lại được)
  { const rowE = (B) => B.ngay[N].rows.find((x) => x.e === 7 && x.kieu === 'lam');
    const oRa = { W: [w(7, N, 'LHP', 'Sáng', { in: '06:45', out: '12:35', r: 901 })], ca: [hc('007', N, 'LHP', 'Ca Sáng', { vao: '06:55', ra: '', gio: 0 }), MA8] };
    const r0 = rowE(dung(oRa).B), kh = khoaChotHrm(r0), V1 = chay({ ...oRa, duyet: [kh] }), b1 = tim(V1.bo, 'gio:901:7');
    ok(rowE(dung({ ...oRa, duyet: [kh] }).B)?.chot?.theo === 'hrm' && !tim(V1.viec, 'gio:901:7') && b1 && /Chốt theo HRM/.test(b1.vi),
      `M12. anh đã "Chốt theo HRM" ca quên chấm ra (HRM đúng, để nguyên) → máy không bù, dòng bỏ qua ghi lý do (${JSON.stringify(V1.bo)})`);
    const V2 = chay({ ...oRa, duyet: [khoaChot(r0)] });
    ok(rowE(dung({ ...oRa, duyet: [khoaChot(r0)] }).B)?.chot?.theo === 'web' && !!tim(V2.viec, 'gio:901:7'), 'M12b. "Chốt theo web" (web đúng, sửa HRM) → máy vẫn bù');
    const oVao = { W: [w(7, N, 'LHP', 'Sáng', { in: '06:45', out: '12:35', r: 901 })], ca: [hc('007', N, 'LHP', 'Ca Sáng', { vao: '', ra: '12:31', gio: 0 }), MA8] };
    const ri = rowE(dung(oVao).B), V3 = chay({ ...oVao, duyet: [ri?.gio?.k] }), b3 = tim(V3.bo, 'gio:901:7');
    ok(!!ri?.gio?.k && !!tim(chay(oVao).viec, 'gio:901:7') && !tim(V3.viec, 'gio:901:7') && b3 && /Duyệt/.test(b3.vi),
      `M12c. anh đã Duyệt giờ lệch ca quên chấm vào (giữ số HRM) → máy không bù (${JSON.stringify(V3.bo)})`); }
  { const so = (id, trang, o = {}) => ({ id, k: `gio:90${id}:7`, loai: 'gio', ma: '007', d: N, cs: 'LHP', gio: { ben: 'ra', gio: '12:35', cu: '06:55', ca_hrm: 'Ca Sáng' }, trang, ...o });
    const L1 = file([hc('007', N, 'LHP', 'Ca Sáng', { vao: '06:55', ra: '12:35' }), MA8]), L2 = file([hc('007', N, 'LHP', 'Ca Sáng', { vao: '06:55', ra: '12:30' }), MA8]);
    ok(thayTren(L1, [so(1, 'da_lam'), so(2, 'loi')]).join() === '1,2', 'M12. file HRM mới đủ hai giờ, giờ bên đã bù = giờ việc → đã thấy trên HRM');
    ok(!thayTren(L2, [so(1, 'da_lam')]).length, 'M12b. giờ ra HRM khác giờ việc → chưa thấy');
    ok(!thayTren(L1, [so(1, 'cho', { thu_lan: 0 })]).length && thayTren(L1, [so(1, 'cho', { thu_lan: 1 })]).join() === '1', 'M12c. dòng chờ: chỉ khi máy đã thử (máy lưu rồi báo web hỏng)');
    ok(!thayTren(L1, [so(1, 'da_lam', { cs: 'ĐK' })]).length && !thayTren(L1, [so(1, 'da_lam', { ma: '008' })]).length && !thayTren(file([hc('007', N, 'LHP', 'Ca Sáng', { vao: '', ra: '12:35' }), MA8]), [so(1, 'da_lam')]).length,
      'M12d. khác chi nhánh / khác người / HRM vẫn thiếu một giờ → chưa thấy');
    const L3 = file([hc('007', N, 'LHP', 'Ca Sáng', { vao: '06:45', ra: '12:31' }), MA8]);
    ok(thayTren(L3, [so(1, 'da_lam', { gio: { ben: 'vao', gio: '06:45', cu: '12:31', ca_hrm: 'Ca Sáng' } })]).join() === '1', 'M12e. bù giờ vào: giờ vào HRM = giờ việc → đã thấy'); }
  { const V = chay({ W: [w(7, N, 'LHP', 'Sáng', { out: '12:35', r: 901 })], ca: [hc('007', N, 'ĐK', 'Ca Sáng', { vao: '06:55', ra: '' }), MA8] }), b = tim(V.bo, 'gio:901:7');
    ok(!gioV(V).length && b && /chi nhánh/.test(b.vi), `M13. HRM chấm ca này ở chi nhánh khác web → máy không bù (máy lọc theo chi nhánh), anh xem (${b?.vi})`);
    const V2 = chay({ W: [w(7, N, 'LHP', 'Sáng', { out: '12:35', r: 901 })], ca: [hc('007', N, 'LHP', 'Ca chiều', { vao: '12:29', ra: '' }), MA8] }), b2 = tim(V2.bo, 'gio:901:7');
    ok(!gioV(V2).length && b2 && /web ghi ca Sáng/.test(b2.vi), `M14. HRM ghi ca khác web → máy không bù giờ web vào ca HRM khác, anh xem (${b2?.vi})`); } }

// ---- N. phần 4 (anh Tiến chốt 17/12/2026): HRM tự phạt 200.000đ mà web không phạt → máy gỡ lịch HRM (XOÁ CA) rồi Tính lại lương
{ const nghiR = (o) => { const { B } = dung(o); return (B.ngay[N]?.rows || []).filter((r) => r.kieu === 'nghi'); };
  const [a] = nghiR({ covers: [cv(41, { reason: 'tu_tim' })] }), [b] = nghiR({ covers: [cv(42, BO)] }), [c] = nghiR({ covers: [cv(43, { reason: 'ma_chay', approved: false })] });
  ok(a && a.cover === 41 && a.ly === 'tu_tim' && a.nghiDuyet === true && a.nghiPhat === 0 && b && b.ly === 'bo_ca' && b.nghiPhat === 200000 && c && c.ly === 'ma_chay' && c.nghiDuyet === false,
    `N0. dòng nghỉ của bảng lương ngày mang lý do / đã duyệt / tiền phạt web (${JSON.stringify([a, b, c].map((r) => r && [r.cover, r.ly, r.nghiDuyet, r.nghiPhat]))})`); }

{ const TT = { reason: 'tu_tim', reason_label: 'Tự tìm người thay' }, Q = (t, d = N, cs = 'LHP') => hn('007', d, cs, t);
  // N1–N3: nghỉ đã duyệt, web không trừ / không phạt
  { const V = chay({ covers: [cv(41, { ...TT, shift: 'Tối' })], ngay: [Q(200000)] }), v = tim(V.viec, 'go:41');
    ok(v && v.loai === 'lich' && v.nguon === 'go' && v.e === 7 && v.ma === '007' && v.ten === 'Hrm 007' && v.d === N && v.ca === 'Tối' && v.cs === 'LHP' && v.tien === 200000 && V.viec.length === 1 && !V.bo.length,
      `N1. nghỉ tự tìm người thay (đã duyệt), HRM tự phạt 200.000đ → một việc gỡ lịch ca Tối LHP (${JSON.stringify(V.viec)})`);
    ok(v && v.gc === 'Gỡ lịch Ca tối 05/11 LHP — nghỉ tự tìm người thay, web không phạt', `N1b. ghi chú việc gỡ lịch (${v?.gc})`); }
  { const V = chay({ covers: [cv(42, { reason: 'ma_chay', shift: 'Chiều' }), cv(43, { reason: 'doi_ca', shift: 'Tối', report_id: 602 })], ngay: [Q(200000)] });
    ok(tim(V.viec, 'go:42')?.ca === 'Chiều' && tim(V.viec, 'go:43')?.ca === 'Tối' && /quản lý đồng ý cho nghỉ/.test(tim(V.viec, 'go:42')?.gc) && /đổi ca/.test(tim(V.viec, 'go:43')?.gc),
      'N2. quản lý đồng ý cho nghỉ, đổi ca cũ: quỹ một ca mà có hai ca nghỉ → gỡ cả hai (ô không có người thì HRM không đổi)'); }
  { const V = chay({ covers: [cv(41, TT)] }), V0 = chay({ covers: [cv(41, TT)], ngay: [Q(0)] });
    ok(!V.viec.length && !V.bo.length && !V0.viec.length && !V0.bo.length, 'N3. HRM không tự phạt → không có việc gỡ'); }
  // N4: quỹ dành cho ca bỏ trước (phần 3)
  { const A = chay({ covers: [cv(13, BO), cv(41, { ...TT, shift: 'Chiều', report_id: 603 })], ngay: [Q(200000)] }), B4 = chay({ covers: [cv(13, BO), cv(41, { ...TT, shift: 'Chiều', report_id: 603 })], ngay: [Q(400000)] });
    ok(tim(A.khop, 'lich:13') && !tim(A.viec, 'go:41') && !tim(A.bo, 'go:41') && tim(B4.khop, 'lich:13') && tim(B4.viec, 'go:41'), 'N4. quỹ 200.000đ có ca bỏ → của ca bỏ, không gỡ; quỹ 400.000đ → ca bỏ + gỡ lịch ca nghỉ'); }
  // N5: nhờ quản lý tìm — gỡ lịch đi cùng phiếu trừ (Ruling R1)
  { const V = chay({ covers: [thay(12, 5.75, { ...NHO, helper: '9 – Web 9', helper_id: 9 })], rows: [nv(7), nv(9)], ngay: [Q(200000)] }), b = tim(V.bo, 'go:12');
    ok(tim(V.bo, 'tru:12') && !tim(V.viec, 'go:12') && b && /phiếu trừ/i.test(b.vi), `N5. nhờ quản lý tìm mà phiếu trừ chưa tính được → không gỡ lịch (kẻo người nghỉ không bị trừ) (${b?.vi})`); }
  // N6: đổi quán
  { const o = { W: [w(7, N, 'ĐK', 'Chiều', { in: '12:30', out: '17:30', gio: 5 })], ca: [MA7, MA8, hc('007', N, 'ĐK', 'Ca chiều', { vao: '12:29', ra: '17:31', gio: 5 })] };
    const V = chay({ ...o, ngay: [Q(200000)] }), v = tim(V.viec, 'gq:7:20261105:LHP');
    ok(v && v.loai === 'lich' && v.nguon === 'gq' && v.e === 7 && v.ma === '007' && v.ca === '' && v.cs === 'LHP' && v.d === N && v.tien === 200000 && V.viec.length === 1,
      `N6. đổi quán: web ghi làm ở ĐK, HRM phạt ở LHP → một việc gỡ mọi lịch ở LHP ngày đó (${JSON.stringify(V.viec)})`);
    ok(v && v.gc === 'Gỡ lịch ở LHP 05/11 — hôm đó làm ca Chiều ĐK, web không phạt', `N6b. ghi chú (${v?.gc})`);
    const V2 = chay({ ...o, ngay: [Q(400000)] }), V3 = chay({ ...o, ngay: [Q(300000)] }), b3 = tim(V3.bo, 'gq:7:20261105:LHP');
    ok(tim(V2.viec, 'gq:7:20261105:LHP')?.tien === 400000 && !V3.viec.length && b3 && /không tròn/.test(b3.vi), 'N6c. hai ca ở quán kia → tiền việc 400.000đ; quỹ 300.000đ không tròn ca → bỏ qua, anh xem');
    const V4 = chay({ covers: [cv(44, { ...TT, branch: 'HS', shift: 'Tối' })], ngay: [Q(200000)] }), v4 = tim(V4.viec, 'gq:7:20261105:LHP');
    ok(v4 && /hôm đó nghỉ ca Tối HS/.test(v4.gc) && !tim(V4.viec, 'go:44'), `N6d. hôm đó chỉ có dòng nghỉ ở quán khác → vẫn là đổi quán (${v4?.gc})`);
    const V5 = chay({ ...o, ca: [...o.ca, hc('007', N, 'LHP', 'Ca Sáng', { vao: '06:40', ra: '12:31' })], ngay: [Q(200000)] }), b5 = tim(V5.bo, 'gq:7:20261105:LHP');
    ok(!V5.viec.some(laGo) && b5 && /chấm công ở LHP/.test(b5.vi), `N6e. (Ruling R6) HRM có công ở LHP mà web không ghi → không gỡ, anh xem (${b5?.vi})`); }
  // N7–N8: anh chưa chốt / cùng quán khác ca → máy bỏ qua, anh xem
  { const V = chay({ ngay: [Q(200000)] }), b = tim(V.bo, 'gq:7:20261105:LHP');
    ok(!V.viec.length && b && /^Web không ghi người này/.test(b.vi) && /\(Thiếu chấm công\) — anh chọn Giữ phạt HRM hoặc Máy gỡ lịch$/.test(b.vi) && b.e === 7 && b.cs === 'LHP' && b.nguon === 'gq',
      `N7. web không ghi gì người này cả ngày → máy không tự làm, anh chọn Giữ phạt HRM / Máy gỡ lịch (${b?.vi})`); }
  // N7b–N7f (phần việc 7 — "Máy gỡ lịch" kiểu B): mục kiểu B mang tiền quỹ phạt khi máy gỡ được; quỹ lẻ / HRM có chấm công ở quán đó → không mời Máy gỡ lịch
  { const V = chay({ ngay: [Q(400000)] }), b = tim(V.bo, 'gq:7:20261105:LHP');
    ok(b && laKieuB(b) && b.tien === 400000 && !V.viec.length, `N7b. mục kiểu B mang tiền quỹ phạt 400.000đ (${JSON.stringify(b)})`);
    const v = b ? viecKieuB(b) : null;
    ok(JSON.stringify(v) === JSON.stringify({ k: 'gq:7:20261105:LHP', loai: 'lich', nguon: 'gq', e: 7, ma: '007', ten: 'Hrm 007', d: N, ca: '', cs: 'LHP', tien: 400000,
      gc: 'Gỡ lịch ở LHP 05/11 — web không ghi người này cả ngày, anh chọn Máy gỡ lịch', b: true }), `N7c. việc Máy gỡ lịch dựng từ mục kiểu B (${JSON.stringify(v)})`);
    const s = { ...v, id: 9, trang: 'cho' }, V2 = chay({ ngay: [Q(200000)] });
    ok(viecVoiB(V, [s]).some((x) => x.k === s.k && cungViec(x, s)) && !viecVoiB(V, []).some((x) => x.k === s.k) && viecVoiB(V, [s]).length === V.viec.length + 1,
      'N7d. việc anh chọn đã vào sổ → máy coi là còn đúng; chưa vào sổ → không tự thêm');
    ok(!viecVoiB(V2, [s]).some((x) => x.k === s.k && cungViec(x, s)), 'N7d. quỹ phạt đổi (400.000 → 200.000đ) → việc trong sổ không còn đúng'); }
  { const V = chay({ ngay: [Q(300000)] }), b = tim(V.bo, 'gq:7:20261105:LHP');
    ok(b && /không tròn/.test(b.vi) && !laKieuB(b) && !('tien' in b), `N7e. quỹ 300.000đ không tròn ca → không mời Máy gỡ lịch (${b?.vi})`); }
  { const V = chay({ ca: [MA7, MA8, hc('007', N, 'LHP', 'Ca Sáng', { vao: '06:40', ra: '12:31' })], ngay: [Q(200000)] }), b = tim(V.bo, 'gq:7:20261105:LHP');
    ok(b && /chấm công ở LHP/.test(b.vi) && !laKieuB(b), `N7f. HRM có chấm công ở LHP mà web không ghi gì cả ngày → không mời Máy gỡ lịch (gỡ mọi lịch đụng ca đã làm) (${b?.vi})`); }
  { const V = chay({ W: [w(7, N, 'LHP', 'Sáng', { in: '06:45', out: '12:30' })], ca: [MA7, MA8, hc('007', N, 'LHP', 'Ca Sáng', { vao: '06:40', ra: '12:31' })], ngay: [Q(200000)] }), b = tim(V.bo, 'gq:7:20261105:LHP');
    ok(!V.viec.length && b && /không ghi nghỉ/.test(b.vi), `N8. cùng quán khác ca: làm ca Sáng có chấm công, HRM phạt thêm một lịch → máy không biết ca nào, anh xem (${b?.vi})`); }
  // N9: chưa duyệt / Chốt theo HRM / người anh chấm trực tiếp
  { const V = chay({ covers: [cv(41, { ...TT, approved: false })], ngay: [Q(200000)] }), b = tim(V.bo, 'go:41');
    ok(!V.viec.length && b && /chưa duyệt/.test(b.vi), 'N9. dòng nghỉ chưa duyệt → bỏ qua');
    const o = { covers: [cv(41, TT)], ngay: [Q(200000)] }, r0 = dung(o).B.ngay[N].rows.find((r) => r.kieu === 'nghi'), V2 = chay({ ...o, duyet: [khoaChotHrm(r0)] }), b2 = tim(V2.bo, 'go:41');
    ok(!V2.viec.length && b2 && /Chốt theo HRM/.test(b2.vi), `N9b. (Ruling R7) anh đã Chốt theo HRM dòng nghỉ → không gỡ (${b2?.vi})`);
    ok(!!tim(chay({ ...o, duyet: [khoaChot(r0)] }).viec, 'go:41'), 'N9c. Chốt theo web → máy vẫn gỡ');
    const V3 = chay({ rows: [nv(21, { code: 'NV01' }), nv(8)], covers: [cv(41, { ...TT, absent_id: 21, absent: 'NV01 – Web NV01' })], ca: [hc('NV01', KHAC, 'LHP', 'Ca Sáng'), MA8], ngay: [hn('NV01', N, 'LHP', 200000)] });
    ok(!V3.viec.length && !V3.bo.length, 'N9d. người anh chấm trực tiếp trên HRM → máy không gỡ, không báo'); }
  // N10: ca đi làm không chấm công cùng quán → vẫn gỡ ca nghỉ
  { const V = chay({ covers: [cv(41, { ...TT, shift: 'Tối' })], W: [w(7, N, 'LHP', 'Chiều', { in: '12:30', out: '17:30', gio: 5 })], ngay: [Q(400000)] });
    ok(tim(V.viec, 'go:41') && !tim(V.bo, 'go:41'), 'N10. cùng quán có ca đi làm HRM không chấm công → vẫn gỡ lịch ca nghỉ, phạt ca đi làm vẫn báo đỏ');
    const V2 = chay({ W: [w(7, N, 'LHP', 'Chiều', { in: '12:30', out: '17:30', gio: 5 })], ngay: [Q(200000)] });
    ok(!V2.viec.length && !V2.bo.some((b) => /^g[oq]:/.test(b.k)), 'N10b. chỉ có ca đi làm không chấm công → không việc gỡ, không báo thêm (quên chấm công)'); }
  // N11: việc lịch so cả ca (Ruling R2)
  { const v = { k: 'go:41', loai: 'lich', tien: 200000, d: N, cs: 'LHP', ca: 'Tối' }, x = { k: 'x2:1', loai: 'cong', tien: 1000, d: N, cs: 'LHP', ca: 'Sáng' };
    ok(cungViec(v, { ...v }) && !cungViec(v, { ...v, ca: 'Chiều' }) && cungViec(x, { ...x, ca: 'Tối' }) && cungViec({ ...v, k: 'gq:7:20261105:LHP', ca: '' }, { ...v, ca: null }), 'N11. việc lịch khác ca → không cùng số (máy không gỡ / thêm nhầm ca); việc phiếu không so ca'); }
  // N12: sổ — gỡ xong thì giữ
  { const v = { k: 'go:41', loai: 'lich', nguon: 'go', tien: 200000, d: N, cs: 'LHP', ca: 'Tối' }, so = (id, trang, o = {}) => ({ id, ...v, trang, ...o }), RONG = { khop: [], bo: [] };
    const R1 = soVoiSo([], [so(1, 'da_lam'), so(2, 'loi', { k: 'go:42' }), so(3, 'da_thay', { k: 'gq:7:20261105:LHP', ca: '' })], RONG);
    ok(R1.giu.map((x) => x.id).join() === '1,2,3' && !R1.xoa.length && !R1.moi.length, 'N12. (Review Focus 5) việc gỡ đã làm / lỗi / đã thấy mà file mới hết phạt → giữ, không đề nghị thêm lại');
    const R2 = soVoiSo([], [so(1, 'cho')], RONG), R3 = soVoiSo([v], [so(1, 'da_lam', { co_san: true })], RONG), R4 = soVoiSo([v], [so(1, 'da_hoan')], RONG);
    ok(R2.xoa.length === 1 && R2.xoa[0].hanh === 'huy' && R3.giu.length === 1 && !R3.moi.length && !R4.moi.length, 'N12b. việc gỡ còn chờ mà hết phạt → huỷ; HRM không có lịch (co_san) mà vẫn phạt → giữ, không lập lại; đã Hoàn lại → không tự lập lại'); }
  // N13: đã thấy trên HRM — phạt ngày người · quán giảm
  { const L0 = file([MA7, MA8], []), L2 = file([MA7, MA8], [Q(200000)]), tr = { cong: 0, tru: 0, phat: 200000, gio: 0, luong: 0, pc: 0, thuc: -200000 };
    const so = (id, trang, o = {}) => ({ id, k: `go:${id}`, loai: 'lich', nguon: 'go', ma: '007', d: N, cs: 'LHP', ca: 'Tối', tien: 200000, trang, truoc: tr, ...o });
    ok(thayTren(L0, [so(1, 'da_lam'), so(2, 'loi')]).join() === '1,2' && !thayTren(L2, [so(1, 'da_lam')]).length, 'N13. gỡ xong, file mới hết phạt 200.000đ ngày đó → đã thấy; còn phạt → chưa');
    ok(!thayTren(L0, [so(1, 'da_lam', { co_san: true })]).length && !thayTren(L0, [so(1, 'da_lam', { truoc: null })]).length && !thayTren(L0, [so(1, 'cho')]).length && thayTren(L0, [so(1, 'cho', { thu_lan: 1 })]).join() === '1',
      'N13b. HRM không có lịch (co_san) / không có số trước → không; dòng chờ chỉ khi máy đã thử');
    const gq = (o) => so(5, 'da_lam', { k: 'gq:7:20261105:LHP', ca: '', tien: 400000, truoc: { ...tr, phat: 400000 }, ...o });
    ok(thayTren(L0, [gq()]).join() === '5' && !thayTren(L2, [gq()]).length, 'N13c. gỡ mọi lịch ở quán: đã thấy khi phạt ngày giảm đủ số việc'); }
  // N14: khoá việc gỡ, ô tích đi cùng
  ok(laGo({ k: 'go:1' }) && laGo({ k: 'gq:7:20261105:LHP' }) && !laGo({ k: 'lich:1' }) && !laGo(null) && banViec('go:12') === 'tru:12' && banViec('tru:12') === 'go:12' && banViec('x2:12') === null && banViec('lich:12') === null,
    'N14. laGo / banViec: việc gỡ lịch và phiếu trừ cùng dòng nghỉ đi cùng một ô tích');
  // N15 (rà soát cuối I2): nhiều việc gỡ cùng người · ngày · quán — chỉ nhận đã thấy đúng số ca HRM đã bỏ phạt (đã làm trước, lỗi sau cùng)
  { const L0 = file([MA7, MA8], []), L2 = file([MA7, MA8], [Q(200000)]), tr4 = { cong: 0, tru: 0, phat: 400000, gio: 0, luong: 0, pc: 0, thuc: -400000 };
    const so = (id, trang, ca, o = {}) => ({ id, k: `go:${id}`, loai: 'lich', nguon: 'go', ma: '007', d: N, cs: 'LHP', ca, tien: 200000, trang, truoc: tr4, ...o });
    ok(thayTren(L2, [so(1, 'da_lam', 'Sáng'), so(2, 'loi', 'Tối')]).join() === '1', `N15. phạt 400.000 → 200.000: một ca gỡ xong, ca kia lỗi → chỉ ca gỡ xong là đã thấy (${thayTren(L2, [so(1, 'da_lam', 'Sáng'), so(2, 'loi', 'Tối')]).join()})`);
    ok(thayTren(L2, [so(1, 'loi', 'Sáng'), so(2, 'da_lam', 'Tối')]).join() === '2', 'N15b. thứ tự: việc đã làm được nhận trước việc lỗi');
    ok(!thayTren(L2, [so(1, 'da_thay', 'Sáng'), so(2, 'loi', 'Tối')]).length, 'N15c. một ca đã thấy từ lượt trước, phạt còn 200.000 → ca lỗi KHÔNG thành đã thấy');
    ok(thayTren(L0, [so(1, 'da_lam', 'Sáng'), so(2, 'loi', 'Tối')]).join() === '1,2', 'N15d. HRM hết phạt ngày đó → mọi việc gỡ của nhóm đã thấy');
    const rows = [so(1, 'da_thay', 'Sáng'), so(2, 'loi', 'Tối'), { id: 3, k: 'x2:3', loai: 'cong', trang: 'da_thay' }, so(4, 'da_hoan', 'Sáng'), so(5, 'cho_xoa', 'Tối', { d: KHAC })];
    ok(soThay(rows).map((x) => x.id).join() === '1,2,5' && !thayTren(L2, soThay(rows)).length, `N15e. thayMay đưa cả việc gỡ đã thấy / đang Hoàn lại vào phép đếm (không đưa phiếu đã thấy, việc đã hoàn lại) (${soThay(rows).map((x) => x.id).join()})`); }
  // N16 (rà soát cuối I4): đổi quán mà HRM có chấm công ở quán bị phạt (ghép sang dòng web quán khác) → không gỡ mọi lịch, anh xem
  { const V = chay({ W: [w(7, N, 'ĐK', 'Chiều', { in: '12:30', out: '17:30', gio: 5 })], ca: [MA7, MA8, hc('007', N, 'LHP', 'Ca chiều', { vao: '12:29', ra: '17:31', gio: 5 })], ngay: [Q(200000)] });
    const b = tim(V.bo, 'gq:7:20261105:LHP');
    ok(!V.viec.some(laGo) && b && /chấm công ở LHP/.test(b.vi), `N16. HRM chấm công ở LHP (ghép với ca web ở ĐK) mà HRM phạt lịch khác ở LHP → không gỡ mọi lịch (${JSON.stringify(V.viec.filter(laGo))} | ${b?.vi})`); } }

// ---- 19/12 chốt lương theo ngày, phần việc 4: việc máy của cả tháng cho trang ngày (viecThang — bln_ngay_tinh.js; như napTuan nhưng tính thẳng từ số liệu trang)
{ const x = dung({ covers: [thay(11, 5.75)] }), V = viecThang({ ...x, month: '2026-11' }), T = viecTuan({ ...x, tu: TU }), v = tim(V.viec, 'x2:11');
  ok(v && V.viec.length === T.viec.length && V.bo.length === T.bo.length && V.khop.length === T.khop.length && JSON.stringify(v.truoc) === JSON.stringify(anhHrm(x.L.ngayTien, v)) && v.truoc,
    `T4a. viecThang = viecTuan của các tuần trong tháng, mỗi việc có số HRM "trước" (${JSON.stringify(V).slice(0, 300)})`);
  const C = viecThang({ ...x, month: '2026-11', daChot: true }), b = tim(C.bo, 'x2:11');
  ok(!C.viec.length && b && b.vi === 'Tháng 11/2026 đã Chốt tháng — máy không sửa' && b.ma === v?.ma, `T4b. tháng đã Chốt tháng: việc chuyển sang bỏ qua (${JSON.stringify(C).slice(0, 300)})`);
  const Z = viecThang({ ...x, L: null, month: '2026-11' });
  ok(!Z.viec.length && !Z.bo.length && !Z.khop.length, 'T4c. chưa có file HRM: không có việc');
  const y = dung({ covers: [thay(13, 5.75, { date: '2026-11-01' })] });
  ok(tim(viecThang({ ...y, month: '2026-11' }).viec, 'x2:13') && !viecThang({ ...y, month: '2026-10' }).viec.length,
    'T4d. tuần vắt hai tháng (T2 26/10 – CN 01/11): ngày 01/11 thuộc tháng 11, không lọt sang tháng 10'); }
{ const z = dung({ ngay: [hn('007', N, 'LHP', 200000)] }), b = tim(viecThang({ ...z, month: '2026-11' }).bo, 'gq:7:20261105:LHP');
  ok(b && laKieuB(b) && b.truoc && JSON.stringify(b.truoc) === JSON.stringify(anhHrm(z.L.ngayTien, b)) && b.truoc.phat === 200000,
    `T4e. (phần việc 7) mục kiểu B có số HRM "trước" — máy cần để biết HRM đã bỏ phạt sau khi gỡ (${JSON.stringify(b)})`); }

// ---- T7.1 (phần việc 7, kế hoạch T1). File HRM đủ mới cho một NGÀY: máy đã Tính lại lương SAU khi hết ngày rồi lấy file sau lần tính lại ấy
{ const nk = { '2026-12': { tinh: '2026-12-08 08:31:00', lay: '2026-12-08 08:40:00' } }, J = JSON.stringify;
  ok(J(fileCuNgay(nk, '2026-12-07', ['2026-12'])) === '[]', 'T7.1a. ngày 07/12: tính lại 08/12 08:31, lấy file 08:40 → đủ mới');
  ok(J(fileCuNgay(nk, '2026-12-08', ['2026-12'])) === '["2026-12"]', 'T7.1b. ngày 08/12: lần tính lại chưa sau khi hết ngày → chưa đủ mới');
  ok(J(fileCuNgay({ '2026-12': { tinh: '2026-12-08 08:31:00', lay: '2026-12-08 08:20:00' } }, '2026-12-07', ['2026-12'])) === '["2026-12"]', 'T7.1c. lấy file trước lần tính lại → chưa đủ mới');
  ok(J(fileCuNgay({}, '2026-12-07', ['2026-12'])) === '["2026-12"]' && J(fileCuNgay(nk, '2026-12-07')) === '[]', 'T7.1d. chưa có nhật ký máy → chưa đủ mới; không có tháng nào để xét → rỗng');
  ok(J(fileCuNgay({ '2026-12': { tinh: '2027-01-01 08:31:00', lay: '2027-01-01 08:40:00' } }, '2026-12-31', ['2026-12'])) === '[]', 'T7.1e. ngày cuối tháng: tính lại sáng 01/01 → đủ mới'); }

// ---- T7.2 (phần việc 7, kế hoạch T2). Tiền ăn thông ca khác cơ sở: máy lập phiếu cộng cho ngày trong tcNgay (ngày chốt bằng nút); ngày khác thì không
{ const ca2 = [{ report_id: 61, branch: 'LHP', shift: 'Sáng', in: '06:45', out: '12:30', gio: 5.75 }, { report_id: 62, branch: 'HS', shift: 'Tối', in: '17:30', out: '23:00', gio: 5.5 }];
  const X = { thong_ca: [{ employee_id: 7, date: N, ca: ca2 }] };
  const o = dung({ X }), co = viecTuan({ ...o, tu: TU, tcNgay: new Set([N]) }), tcs = co.viec.filter((v) => v.nguon === 'tc');
  ok(tcs.length === 2 && tcs.every((v) => v.loai === 'cong' && v.tien === 12500 && v.e === 7 && v.ma === '007' && v.ten === 'Hrm 007' && v.d === N)
     && JSON.stringify(tcs.map((v) => [v.k, v.cs, v.ca]).sort()) === JSON.stringify([['tc:7:20261105:61', 'LHP', 'Sáng'], ['tc:7:20261105:62', 'HS', 'Tối']]),
    `T7.2a. làm 2 cơ sở ngày trong tcNgay → mỗi ca một phiếu cộng 12.500đ (${JSON.stringify(tcs)})`);
  ok(tcs.every((v) => /^Phụ cấp thông ca 05\/11 \(/.test(v.gc || '')), `T7.2b. ghi chú phiếu thông ca như file cuối tháng (${tcs[0]?.gc})`);
  const khong = viecTuan({ ...o, tu: TU, tcNgay: new Set() }), cu = viecTuan({ ...o, tu: TU });
  ok(![...khong.viec, ...khong.bo, ...khong.khop, ...cu.viec, ...cu.bo, ...cu.khop].some((v) => v.nguon === 'tc'), 'T7.2c. tcNgay rỗng / không truyền (máy cũ, ngày đổi từ Chốt tuần) → không có việc thông ca');
  const daCo = viecTuan({ ...dung({ X, phieu: [hp('007', N, 'LHP', false, 12500)] }), tu: TU, tcNgay: new Set([N]) });
  ok(daCo.viec.filter((v) => v.nguon === 'tc').map((v) => v.cs).join() === 'HS' && /HRM đã có phiếu/.test(tim(daCo.khop, 'tc:7:20261105:61')?.vi || ''),
    'T7.2d. HRM đã có phiếu thông ca 12.500đ ở LHP → việc LHP vào "khớp", còn việc HS');
  const ngoaiTuan = viecTuan({ ...o, tu: '2026-11-09', tcNgay: new Set([N]) });
  ok(!ngoaiTuan.viec.some((v) => v.nguon === 'tc'), 'T7.2e. ngày không thuộc tuần đang tính → không có việc thông ca'); }

// ---- G. 19/12 (thử số thật tháng 12): người thử việc đã GHÉP MÃ (web mã TV…, HRM mã số). Dòng nghỉ của người đó phải theo mã HRM như ca đi làm —
// trước đây dòng nghỉ còn mã TV nên phần 4 tưởng web không ghi gì ở quán bị phạt (kiểu B "gq") → máy chủ từ chối lúc Chốt ngày.
{ const GH = { rows: [nv(7, { code: 'TV7' }), nv(8)], G: [{ e: 7, ma: '007' }],
    covers: [cv(14, { reason: 'ma_chay', reason_label: 'Quản lý đồng ý cho nghỉ', absent: 'TV7 – Web 7' })],
    ca: [MA7, MA8, hc('007', N, 'ĐK', 'Ca chiều', { vao: '12:29', ra: '17:31' })], ngay: [hn('007', N, 'LHP', 200000)] };
  const V = chay(GH), g = tim(V.viec, 'go:14'), gq = [...V.viec, ...V.bo].filter((v) => /^gq:/.test(v.k));
  ok(g && g.loai === 'lich' && g.ma === '007' && g.cs === 'LHP' && g.ca === 'Sáng' && !gq.length,
    `G1. người thử việc đã ghép mã, nghỉ quản lý đồng ý ở LHP, HRM tự phạt ở LHP → máy gỡ lịch ca nghỉ (go:14), không ra "gq" (được ${JSON.stringify(V.viec.map((v) => v.k))} / bỏ ${JSON.stringify(V.bo.map((v) => v.k))})`);
  const r = Object.values(dung(GH).B.ngay[N]?.rows || []).find((x) => x.kieu === 'nghi');
  ok(r && r.code === '007' && r.e === 7, `G2. dòng nghỉ trong bảng ngày mang mã HRM 007 (được ${r?.code})`); }

// ---- BC. bù cả ca thiếu chấm công (anh Tiến chốt 22/12/2026 — "mã 132 cho máy tự bổ sung ca"): web đi làm, HRM có lịch mà không có giờ vào lẫn ra,
// HRM tự phạt 200.000đ → mục "máy bỏ qua" mời anh chọn Máy bù cả ca (không tự làm); không bù được thì ghi lý do
{ const caB = (V) => V.bo.filter((b) => b.nguon === 'ca'), caV = (V) => V.viec.filter((v) => String(v.k).startsWith('ca:'));
  const Q = (t, cs = 'HS', d = N) => hn('007', d, cs, t);
  const chieu = (o = {}, x = {}) => ({ ...w(7, N, 'HS', 'Chiều', { in: '12:30', out: '17:30', r: 931, ...o }), ...x });
  const sang = (o = {}) => w(7, N, 'HS', 'Sáng', { in: '06:45', out: '12:30', r: 941, ...o });
  // BC1
  { const V = chay({ W: [chieu()], ngay: [Q(200000)] }), b = tim(V.bo, 'ca:931:7');
    ok(caB(V).length === 1 && b && laBuCa(b) && b.nguon === 'ca' && b.e === 7 && b.ma === '007' && b.ten === 'Hrm 007' && b.d === N && b.ca === 'Chiều' && b.cs === 'HS' && b.tien === 200000 && !caV(V).length,
      `BC1. ca Chiều HS đi làm, HRM không chấm công, tự phạt 200.000đ → một mục mời Máy bù cả ca, máy không tự làm (${JSON.stringify(caB(V))})`);
    ok(b && JSON.stringify(b.gio) === JSON.stringify({ ben: 'ca', vao: '12:30', ra: '17:30', ca_hrm: 'Ca chiều', tg: '12:30 - 17:30' }), `BC1b. giờ bù = giờ phiếu ca web, hàng ca HRM (${JSON.stringify(b?.gio)})`);
    ok(!V.bo.some((x) => String(x.k).startsWith('gq:')), 'BC1c. không còn mục gỡ lịch "web không ghi nghỉ" cho ngày đó');
    // BC2
    const v1 = b && viecBuCa(b, true), v0 = b && viecBuCa(b, false);
    ok(PHAT_BU_CA === 40000 && JSON.stringify(v1) === JSON.stringify({ k: 'ca:931:7', loai: 'gio', nguon: 'ca', e: 7, ma: '007', ten: 'Hrm 007', d: N, ca: 'Chiều', cs: 'HS', tien: 200000,
      gio: { ben: 'ca', vao: '12:30', ra: '17:30', ca_hrm: 'Ca chiều', tg: '12:30 - 17:30', phat: true }, gc: 'Bù cả ca Chiều 05/11 HS 12:30–17:30 theo phiếu ca web, phạt quên 40.000đ' }),
      `BC2. việc Máy bù cả ca · phạt quên 40.000đ (${JSON.stringify(v1)})`);
    ok(v0 && v0.gio.phat === false && v0.gc === 'Bù cả ca Chiều 05/11 HS 12:30–17:30 theo phiếu ca web, không phạt', `BC2b. việc Máy bù cả ca · không phạt (${v0?.gc})`);
    // BC7
    const s = { ...v1, id: 5, trang: 'cho' };
    ok(cungViec(v1, s) && !cungViec(v1, { ...s, gio: { ...s.gio, phat: false } }) && !cungViec(v1, { ...s, gio: { ...s.gio, ra: '17:00' } }) && !cungViec(v1, { ...s, gio: { ...s.gio, vao: '12:00' } }),
      'BC7. cùng việc bù cả ca: so cả giờ vào, giờ ra, có phạt');
    const daLam = { ...s, trang: 'da_lam', ngay: N, d: undefined }, L2 = (ra) => file([MA7, MA8, hc('007', N, 'HS', 'Ca chiều', { vao: '12:30', ra })]);
    ok(JSON.stringify(thayTren(L2('17:30'), [daLam], [])) === '[5]' && JSON.stringify(thayTren(L2('17:10'), [daLam], [])) === '[]' && JSON.stringify(thayTren(file([MA7, MA8]), [daLam], [])) === '[]',
      'BC7b. máy đã thấy khi file HRM có ca đủ giờ vào – ra đúng phiếu ca; giờ ra khác / chưa có ca → chưa');
    // BC8 (ruling): việc anh đã chọn (đã vào sổ) còn đúng khi so trước lúc máy làm
    const s0 = { ...v0, id: 6, trang: 'cho' };
    ok(viecVoiB(V, [s]).some((x) => x.k === 'ca:931:7' && cungViec(x, s) && x.gio.phat === true) && viecVoiB(V, [s0]).some((x) => x.k === 'ca:931:7' && cungViec(x, s0) && x.gio.phat === false)
      && !viecVoiB(V, []).some((x) => x.k === 'ca:931:7'), 'BC8. việc bù cả ca đã vào sổ → còn đúng (phạt theo nút đã chọn); chưa vào sổ → không tự thêm'); }
  // BC3–BC4: hai ca thiếu cùng quán
  { const A = chay({ W: [sang(), chieu()], ngay: [Q(400000)] }), Z = chay({ W: [sang(), chieu()], ngay: [Q(200000)] });
    // rà soát cuối (Final: Ruling): ngày có hơn một ca của người đó ở quán → không mời (tiện ích bấm nhầm khối, dòng mang phạt trừ hai lần) — ghi lý do
    ok(caB(A).length === 2 && caB(A).every((b) => !laBuCa(b) && !('gio' in b) && /đúng một ca/.test(b.vi)),
      `BC3. hai ca thiếu cùng quán, HRM phạt 400.000đ → không mời, ghi lý do một ca (${JSON.stringify(caB(A).map((b) => [b.k, b.vi]))})`);
    const S1 = chay({ W: [sang(), chieu()], ca: [MA7, MA8, hc('007', N, 'HS', 'Ca Sáng')], ngay: [Q(200000)] }), c1 = tim(S1.bo, 'ca:931:7');
    ok(c1 && !laBuCa(c1) && !('gio' in c1) && /đúng một ca/.test(c1.vi) && !tim(S1.bo, 'ca:941:7'),
      `BC3b. ca Sáng có chấm công + ca Chiều thiếu cùng quán, HRM phạt 200.000đ → không mời ca Chiều, ghi lý do một ca (${JSON.stringify(caB(S1).map((b) => [b.k, b.vi]))})`);
    ok(caB(Z).length === 2 && caB(Z).every((b) => !laBuCa(b) && !('gio' in b) && /không khớp/.test(b.vi)), `BC4. hai ca thiếu mà HRM phạt 200.000đ (lịch dài?) → không mời, ghi lý do (${caB(Z)[0]?.vi})`); }
  // BC5: tiền mặt / thiếu giờ ra / đã tích Thử việc, Nghỉ việc
  { const tm = chay({ W: [chieu({}, { tm: true, cash: 100000 })], ngay: [Q(200000)] }), b = tim(tm.bo, 'ca:931:7');
    ok(b && !laBuCa(b) && /tiền mặt/.test(b.vi), `BC5. ca trả tiền mặt → không mời, ghi lý do (${b?.vi})`);
    const ra = chay({ W: [chieu({ out: '' })], ngay: [Q(200000)] }), b2 = tim(ra.bo, 'ca:931:7');
    ok(b2 && !laBuCa(b2) && /chưa có giờ ra/.test(b2.vi), `BC5b. phiếu ca web chưa có giờ ra → không mời (${b2?.vi})`);
    const tv = chay({ W: [chieu()], ngay: [Q(200000)], duyet: [khoaThu(7, N, 931)] }), nvx = chay({ W: [chieu()], ngay: [Q(200000)], duyet: [khoaNghiViec(7, N, 931)] });
    ok(!caB(tv).length && !caV(tv).length && !caB(nvx).length, `BC5c. đã tích Thử việc / Nghỉ việc → không có mục bù cả ca (${JSON.stringify([...caB(tv), ...caB(nvx)])})`); }
  // BC6: HRM phạt ở LL mà web ghi làm ĐK (không phạt ở ĐK) → lý do; không phạt ở đâu → lý do khác
  { const V = chay({ W: [w(7, N, 'ĐK', 'Tối', { in: '17:30', out: '23:00', r: 951 })], ngay: [Q(200000, 'LL')] }), b = tim(V.bo, 'ca:951:7');
    ok(b && !laBuCa(b) && /LL/.test(b.vi) && /ĐK/.test(b.vi), `BC6. HRM để lịch ở LL, web ghi ĐK → không mời, ghi lý do (${b?.vi})`);
    const K = chay({ W: [chieu()], ngay: [Q(0)] }), b2 = tim(K.bo, 'ca:931:7');
    ok(b2 && !laBuCa(b2) && /không tự phạt/.test(b2.vi), `BC6b. HRM không tự phạt ca này (chưa có lịch) → không mời, ghi lý do (${b2?.vi})`);
    const X = chay({ rows: [nv(21, { code: 'NV01' }), nv(8)], W: [{ ...w(21, N, 'HS', 'Chiều', { in: '12:30', out: '17:30', r: 961 }), code: 'NV01' }], ca: [hc('NV01', KHAC, 'LHP', 'Ca Sáng'), MA8], ngay: [hn('NV01', N, 'HS', 200000)] });
    ok(!caB(X).length, `BC6c. người anh chấm trực tiếp trên HRM → không có mục (${JSON.stringify(caB(X))})`); }
}

// ---- L1 (rà soát cuối 22/12, I1): tuần quá MAX_VIEC việc → máy làm MAX_VIEC việc lượt này (Hoàn lại trước, rồi theo ngày), còn lại lượt sau — không đứng cả tuần
{ const v = (id, ngay) => ({ id, ngay, k: `x2:${id}` });
  const lam = Array.from({ length: MAX_VIEC + 10 }, (_, i) => v(100 + i, i < 5 ? '2026-11-06' : '2026-11-03')), xoa = [v(1, '2026-11-07'), v(2, '2026-11-04')];
  const c = catLuot(lam, xoa);
  ok(c.lam.length + c.xoa.length === MAX_VIEC && c.xoa.length === 2 && c.con === 12, `L1a. cắt đúng ${MAX_VIEC} việc, Hoàn lại trước, còn 12 (${c.lam.length}+${c.xoa.length}, còn ${c.con})`);
  ok(c.lam.every((s) => s.ngay === '2026-11-03') && c.lam[0].id === 105, `L1b. việc mới theo ngày rồi số sổ (${c.lam[0]?.id} ${c.lam[0]?.ngay})`);
  const d = catLuot(lam.slice(0, 3), xoa);
  ok(d.lam.length === 3 && d.xoa.length === 2 && d.con === 0, `L1c. ít việc → giữ nguyên (${d.lam.length}+${d.xoa.length})`); }

console.log(hong.length ? `HỎNG ${hong.length}/${n}:\n- ${hong.join('\n- ')}` : `ĐẠT ${n}/${n} ý`);
process.exit(hong.length ? 1 : 0);
