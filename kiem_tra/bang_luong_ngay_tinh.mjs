// Bài thử hàm thuần docs/js/bang_luong_ngay_tinh.js (Bảng lương theo ngày — trang thử, tệp 304) + phần đọc tiền của docLuongHrm.
// Chạy: node kiem_tra/bang_luong_ngay_tinh.mjs
import './_dem_jsc.js';   // jsc không có console / process
import { docLuongHrm, phieuHrm, phieuTrangThai } from '../docs/js/bang_cong_hrm_tinh.js';
import { CHI_XEM, KHONG_DB, bangLuongNgay, quenGio, khoaDuyet, khoaThu, khoaNghiViec, THU_TOI_DA, khoaChot, khoaChotHrm, khoaThua, tepSo, theoNhanVien, locNhanVien, thongCaChotHrm } from '../docs/js/bang_luong_ngay_tinh.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const CSH = { LHP: 'Milano coffee LHP', 'ĐK': 'Milano Coffee Đông Khê', HS: 'Milano Coffee Hồ Sen', LL: 'LeLa Cafe', LLB: 'LELA WORKING BOX' };
const KHUNG = { 'Ca Sáng': '06:45 - 12:30', 'Ca chiều': '12:30 - 17:30', 'Ca tối': '17:30 - 23:00', 'Full time ca tối': '15:00 - 23:00' };
const DAU_CA = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Lương cơ bản', 'Loại hợp đồng', 'Mức lương tính công', 'Chi nhánh', 'Bộ phận', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc', 'Giờ check-in thực tế', 'Giờ check-out thực tế', 'Số giờ làm việc', 'Số giờ làm việc quy đổi', 'Lương', 'Phạt Đi muộn', 'Phạt Về sớm', 'Phạt Quên checkin', 'Phạt Quên checkout', 'Phạt Không hoàn thành giao việc', 'Phụ cấp ca', 'Thực nhận'];
const DAU_NGAY = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Bộ phận', 'Loại nhân viên', 'Loại hợp đồng', 'Chi nhánh', 'Số ca', 'Giờ thực tế', 'Giờ tính lương', 'Lương hệ số', ' Lương ngày', 'Tổng số tiền phụ cấp', 'Phiếu cộng tiền', 'Tổng số tiền phạt', 'Phiếu trừ tiền', 'Thực nhận', 'Ghi chú'];
const DAU_PH = ['Mã nhân viên', 'Nhân viên', 'Loại phiếu', 'Tên phiếu', 'Loại', 'Phạm vi', 'Ngày áp dụng', 'Giá trị', 'Ghi chú'];
const dmy = (d) => { const [y, m, x] = d.split('-'); return `${x}/${m}/${y}`; };
// một dòng "Lương theo ca": o = { vao, ra, gio, muc, muon (phạt đi muộn), pc, ft }
const hc = (ma, d, cs, ca, o = {}) => { const muc = o.muc ?? 20000, gio = o.gio ?? 5.75, luong = o.luong ?? Math.round(gio * muc);
  return [dmy(d), 'T2', 'Hrm ' + ma, ma, o.ft ? 'Toàn thời gian' : 'Bán thời gian', o.ft ? (o.mucFt ?? 7000000) : muc, 'Chính thức', o.ft ? (o.mucFt ?? 7000000) : muc, CSH[cs] || cs, 'Phục vụ', ca, 'Ca thường', o.tg || KHUNG[ca] || '', o.vao ?? '06:44', 'ra' in o ? o.ra : '12:31', '05:45:00', gio, luong, o.muon || 0, 0, o.qi || 0, o.qo || 0, 0, o.pc || 0, luong - (o.muon || 0) - (o.qi || 0) - (o.qo || 0) + (o.pc || 0)]; };
const hn = (ma, d, cs, o = {}) => [dmy(d), 'T2', 'Hrm ' + ma, ma, 'Phục vụ', 'PARTTIME', 'Chính thức', CSH[cs] || cs, o.ca ?? 1, o.gio ?? 0, o.gio ?? 0, 0, o.luong ?? 0, o.pc ?? 0, o.cong ?? 0, o.phat ?? 0, o.tru ?? 0, 0, null];
const hp = (ma, d, cs, tru, tien, ten = 'Phiếu thử') => [ma, 'Hrm ' + ma, tru ? 'Phiếu trừ tiền' : 'Phiếu cộng tiền', ten, 'Ngày cụ thể', CSH[cs] || cs, dmy(d), tien, ''];
const file = (ca, ngay = [], phieu = []) => docLuongHrm({ 'Lương theo ca': [DAU_CA, ...ca], 'Lương theo ngày': [DAU_NGAY, ...ngay], 'Phiếu cộng tiền, trừ tiền': [DAU_PH, ...phieu] });
// một ca thực tế trên web (app_bc_luong_ngay)
const w = (e, d, cs, ca, o = {}) => ({ e, code: String(e), name: 'Web ' + e, d, cs, ca, in: o.in ?? '06:45', out: o.out ?? '12:30', r: o.r ?? 1000 + e, gio: o.gio ?? 5.75, ft: !!o.ft, ft_phu: false, tm: !!o.tm, cash: o.tm ? o.cash ?? 0 : null, cash_hong: false });
const D0 = (rows = [], covers = []) => ({ rows, covers });
const nv = (e, o = {}) => ({ employee_id: e, code: String(e), name: 'Web ' + e, pay_cash: false, am: [], ...o });
const chay = (W, L, D = D0(), X = {}, duyet = [], thuKhac = {}, tep) => { const P = phieuHrm(D, X); return bangLuongNgay({ W, L, D, P, T: phieuTrangThai(P, L).T, thang: '2026-11', duyet, thuKhac, tep }); };
const dongCua = (B, d, e, ca) => B.ngay[d]?.rows.find((r) => r.e === e && (ca == null || r.ca === ca));
const N = '2026-11-05';

// ---- A. docLuongHrm đọc thêm tiền
{ const L = file([hc('007', N, 'LHP', 'Ca Sáng', { muon: 12000, pc: 20000, gio: 5.5 })], [hn('007', N, 'LHP', { gio: 5.5, luong: 110000, pc: 20000, phat: 12000, cong: 30000, tru: 5000 }), hn('007', N, 'ĐK', {})]);
  ok(L.coTien === true && L.ca[0].luong === 110000 && L.ca[0].phat === 12000 && L.ca[0].pc === 20000 && L.ca[0].muc === 20000 && L.ca[0].ft === false, 'A1. đọc lương / phạt / phụ cấp từng ca');
  const k = `7|${N}|milano coffee lhp`; ok(L.ngayTien && L.ngayTien[k]?.luong === 110000 && L.ngayTien[k].cong === 30000 && L.ngayTien[k].tru === 5000 && L.ngayTien[k].phat === 12000 && Object.keys(L.ngayTien).length === 1, 'A2. đọc tiền theo ngày, bỏ dòng toàn số 0');
  const cu = docLuongHrm({ 'Lương theo ca': [DAU_CA.slice(0, 17), hc('007', N, 'LHP', 'Ca Sáng').slice(0, 17)] });
  ok(cu.coTien === false && cu.ca[0].luong === undefined && cu.ngayTien === null && cu.caDu === true, 'A3. file không có cột Lương: coTien = false, phần cũ vẫn đọc được'); }

// ---- B. một ca hai bên
{ const B = chay([w(7, N, 'LHP', 'Sáng')], file([hc('007', N, 'LHP', 'Ca Sáng')]), D0([nv(7)])), r = dongCua(B, N, 7);
  ok(r.tt === 'khop' && r.web.luong === 115000 && r.hrm.luong === 115000 && r.hrm.vao === '06:44' && B.tong.lech === 0 && B.tong.khop === 1, 'B1. ca khớp: lương web = giờ × lương giờ HRM, không lệch'); }
{ const B = chay([w(7, N, 'LHP', 'Sáng')], file([hc('007', N, 'LHP', 'Ca Sáng', { vao: '07:19', gio: 5.18 })]), D0([nv(7)])), r = dongCua(B, N, 7);
  ok(r.tt === 'lech' && /Giờ tính lương lệch 0,57 giờ/.test(r.lech[0]) && /vào muộn hơn 34 phút/.test(r.lech[0]) && /HRM ít hơn 11\.400đ/.test(r.lech[0]), 'B2. HRM vào muộn → giờ tính lương lệch, ghi rõ lương HRM ít hơn bao nhiêu'); }
{ const B = chay([w(7, N, 'LHP', 'Sáng')], file([hc('007', N, 'LHP', 'Ca Sáng', { ra: '13:20' })]), D0([nv(7)])), r = dongCua(B, N, 7);
  ok(r.tt === 'khop' && r.ghi.some((t) => /ra muộn hơn 50 phút/.test(t)), 'B3. bấm ra muộn nhưng giờ tính lương không đổi → không báo lệch, chỉ ghi chú'); }
{ const B = chay([w(7, N, 'LHP', 'Sáng')], file([hc('007', N, 'LHP', 'Ca Sáng', { ra: '', gio: 0 })]), D0([nv(7)])), r = dongCua(B, N, 7);
  ok(r.tt === 'lech' && /^Thiếu check out/.test(r.lech[0]) && !/thiếu giờ ra/.test(r.lech[0]) && /mất 115\.000đ/.test(r.lech[0]) && r.lech.length === 1, 'B4. HRM có giờ vào, không có giờ ra: ghi "Thiếu check out", báo mất bao nhiêu tiền'); }
{ const B = chay([w(7, N, 'LHP', 'Sáng'), w(8, N, 'LHP', 'Sáng')], file([hc('007', N, 'LHP', 'Ca Sáng')]), D0([nv(7), nv(8)])), r = dongCua(B, N, 8);
  ok(r.tt === 'ngoai' || (r.hrmVi === 'ngoai' && r.tt === 'khongso'), 'B5. người không có trong file HRM: không so'); }
{ const B = chay([w(7, N, 'LHP', 'Sáng'), w(7, N, 'ĐK', 'Tối', { in: '17:30', out: '23:00', gio: 5.5, r: 2 })], file([hc('007', N, 'LHP', 'Ca Sáng')]), D0([nv(7)])), r = dongCua(B, N, 7, 'Tối');
  ok(r.tt === 'lech' && /HRM chưa có ca này/.test(r.lech[0]) && !r.hrm, 'B6. web có ca, HRM không có → báo thêm ca trên HRM'); }
{ const B = chay([w(7, N, 'LHP', 'Sáng')], file([hc('007', N, 'LHP', 'Ca Sáng'), hc('007', N, 'HS', 'Ca tối', { vao: '17:30', ra: '23:00', gio: 5.5 })]), D0([nv(7)])), r = B.ngay[N].rows.find((x) => x.kieu === 'hrm');
  ok(r && r.cs === 'HS' && r.ca === 'Tối' && r.tt === 'lech' && /web không ghi đi làm/.test(r.lech[0]), 'B7. HRM có công, web không ghi → dòng "chỉ HRM" ở đúng ca, đúng cơ sở'); }
{ const B = chay([w(7, N, 'LHP', 'Sáng')], file([hc('007', N, 'ĐK', 'Ca Sáng')]), D0([nv(7)])), r = dongCua(B, N, 7);
  ok(r.tt === 'lech' && /HRM chấm công ở ĐK, web ghi LHP/.test(r.lech[0]), 'B8. khác chi nhánh'); }
{ const B = chay([w(7, N, 'LHP', 'Sáng')], file([hc('007', N, 'LHP', 'Ca Sáng', { muon: 87000, pc: 20000 })]), D0([nv(7)])), r = dongCua(B, N, 7);
  ok(r.tt === 'khop' && r.hrm.phat === 87000 && r.hrm.pc === 20000, 'B9. phạt đi muộn và phụ cấp ca của HRM: hiện số, không tính là lệch'); }
{ const B = chay([w(7, N, 'LHP', 'Sáng')], file([hc('007', N, 'LHP', 'Ca Sáng', { luong: 80000 })]), D0([nv(7)])), r = dongCua(B, N, 7);
  ok(r.tt === 'lech' && /^Lương lệch 35\.000đ: web 115\.000đ · HRM 80\.000đ/.test(r.lech[0]), 'B10. giờ bằng nhau mà lương khác từ 10.000đ → báo lương lệch'); }
{ const cu = docLuongHrm({ 'Lương theo ca': [DAU_CA.slice(0, 17), hc('007', N, 'LHP', 'Ca Sáng', { vao: '07:19', gio: 5.18 }).slice(0, 17)] });
  const B = chay([w(7, N, 'LHP', 'Sáng')], cu, D0([nv(7)])), r = dongCua(B, N, 7);
  ok(B.coTien === false && r.tt === 'lech' && /Giờ tính lương lệch/.test(r.lech[0]) && !/lương HRM/.test(r.lech[0]) && r.hrm.luong == null, 'B11. file cũ chưa có tiền: vẫn so được ca và giờ'); }
{ const B = chay([w(7, N, 'LHP', 'Sáng')], null, D0([nv(7)])), r = dongCua(B, N, 7);
  ok(B.coL === false && r.hrmVi === 'chua' && r.tt === 'khongso' && r.web.luong == null && B.tong.lech === 0, 'B12. chưa có file HRM: chỉ có số web, không báo lệch'); }

// ---- C. trả ngoài, lương tháng, Box, một dòng HRM phủ hai ca
{ const B = chay([w(9, N, 'LHP', 'Chiều', { tm: true, cash: 150000, in: '12:30', out: '17:30', gio: 5 }), w(10, N, 'LHP', 'Chiều', { tm: true, cash: 0, in: '12:30', out: '17:30', gio: 5 })], file([hc('007', N, 'LHP', 'Ca Sáng')]), D0([nv(9), nv(10)]));
  const a = dongCua(B, N, 9), b = dongCua(B, N, 10);
  ok(a.web.luong === 150000 && a.hrmVi === 'tm' && a.tt === 'khongso' && a.nhan.includes('tm'), 'C1. trả ngoài: lương = tiền đã trả, không so với HRM');
  ok(b.tt === 'lech' && /chưa ghi tiền/.test(b.lech[0]), 'C2. ca trả ngoài chưa ghi tiền → báo đỏ');
  // anh Tiến 10/12: phía HRM của ca trả ngoài hiện giờ web + tiền mặt đã trả, cộng vào số HRM của ngày (đếm riêng phần tiền mặt)
  ok(a.tienMat && a.tienMat.vao === '12:30' && a.tienMat.ra === '17:30' && a.tienMat.gio === 5 && a.tienMat.luong === 150000 && b.tienMat && b.tienMat.luong === 0, 'C2b. ca trả ngoài có tienMat = giờ web + tiền đã trả (chưa ghi tiền thì 0)');
  ok(B.ngay[N].hrm.tm === 150000 && B.ngay[N].hrm.tien >= 150000, 'C2c. số HRM của ngày cộng tiền mặt đã trả, ghi riêng hrm.tm'); }
{ const B = chay([w(9, N, 'LHP', 'Sáng', { tm: true, cash: 150000 })], file([hc('009', N, 'LHP', 'Ca Sáng')]), D0([nv(9)])), r = dongCua(B, N, 9);
  ok(r.tt === 'lech' && /dễ trả hai lần/.test(r.lech[0]) && !r.tienMat, 'C3. ca trả ngoài mà HRM cũng có công → báo dễ trả hai lần; phía HRM giữ số của HRM (không thay bằng tiền mặt)'); }
{ const B = chay([w(11, N, 'LHP', 'Chiều', { ft: true, in: '15:00', out: '17:30', gio: 2.5 }), w(11, N, 'LHP', 'Tối', { ft: true, in: '17:30', out: '23:00', gio: 5.5, r: 3 })], file([hc('011', N, 'LHP', 'Full time ca tối', { ft: true, vao: '15:00', ra: '23:00', gio: 8, luong: 250000 })]), D0([nv(11)]));
  const a = dongCua(B, N, 11, 'Chiều'), b = dongCua(B, N, 11, 'Tối');
  ok(b.tt === 'khop' && b.nhan.includes('ft') && b.hrm.luong === 250000 && b.web.luong == null && a.hrmVi === 'chung' && a.chung === 'Tối' && a.tt === 'khop', 'C4. lương tháng: một dòng HRM phủ hai ca web, tiền HRM ở ca chính (Tối 5,5 giờ), ca Chiều ghi chung; không so giờ / tiền'); }
{ const B = chay([w(7, N, 'LHP', 'Sáng')], file([hc('007', N, 'LHP', 'Ca Sáng'), hc('007', N, 'LLB', 'Ca tối', { vao: '17:30', ra: '23:00' })]), D0([nv(7)])), r = B.ngay[N].rows.find((x) => x.cs === 'LLB');
  ok(r && r.hrmVi === 'box' && r.tt === 'khongso' && B.tong.lech === 0, 'C5. ca ở Box (web không chấm công Box): hiện, không tính lệch');
  ok(B.hrmCo[`${N}|Tối|LLB`] === 1 && !r.chot, 'C6. ca ở Box vẫn đếm là 1 người có chấm công HRM (dòng cơ sở không ghi 0 người); không có nút Chốt'); }

// ---- D. nghỉ / làm hộ / x2 / trừ / phạt — luật lấy nguyên từ phieuHrm
{ const cov = [{ id: 1, report_id: 1007, date: N, branch: 'LHP', shift: 'Sáng', absent_id: 8, absent: '8 – Web 8', helper_id: 7, helper: '7 – Web 7', reason: 'nho_ql', reason_label: 'Nhờ quản lý tìm', x2: true, hours: 5.75, deduct_hours: 5.75, fine: 0, approved: true }];
  const D = D0([nv(7), nv(8)], cov), W = [w(7, N, 'LHP', 'Sáng')];
  let B = chay(W, file([hc('007', N, 'LHP', 'Ca Sáng'), hc('008', '2026-11-06', 'LHP', 'Ca Sáng')]), D), a = dongCua(B, N, 7), b = dongCua(B, N, 8);
  ok(a.nhan.includes('ho') && a.nhan.includes('x2') && a.web.cong === 115000 && a.tt === 'phieu' && /HRM chưa có phiếu cộng 115\.000đ \(x2\)/.test(a.lechP[0]) && !a.lech.length, 'D1. người làm hộ được x2: cộng = giờ x2 × lương giờ; HRM chưa có phiếu → dòng vàng (thiếu phiếu), không phải lệch chấm công');
  ok(b && b.kieu === 'nghi' && b.nhan.includes('nghi') && b.ca === 'Sáng' && b.cs === 'LHP' && b.web.tru === 115000 && /HRM chưa có phiếu trừ 115\.000đ/.test(b.lechP[0]) && /Nhờ quản lý tìm/.test(b.ghi[0]) && /Web 7 làm thay \(x2\)/.test(b.ghi[0]), 'D2. người nghỉ có dòng ở đúng ca, bị trừ bằng tiền x2 của người thay');
  ok(B.ngay[N].lech === 0 && B.ngay[N].phieu === 2 && B.tong.phieu === 2, 'D3. đếm riêng dòng thiếu phiếu');
  B = chay(W, file([hc('007', N, 'LHP', 'Ca Sáng'), hc('008', '2026-11-06', 'LHP', 'Ca Sáng')], [], [hp('007', N, 'LHP', false, 115000), hp('008', N, 'LHP', true, 115000)]), D); a = dongCua(B, N, 7); b = dongCua(B, N, 8);
  ok(a.tt === 'khop' && a.hrm.cong === 115000 && b.tt === 'khop' && b.hrm.tru === 115000 && B.tong.phieu === 0, 'D4. HRM đã có đủ phiếu cộng / trừ → khớp, số phiếu hiện bên cột HRM');
  ok(a.hrm.phieuDs?.length === 1 && a.hrm.phieuDs[0].tru === false && a.hrm.phieuDs[0].tien === 115000 && /khớp cộng x2 của web/.test(a.hrm.phieuDs[0].khop) && b.hrm.phieuDs?.length === 1 && b.hrm.phieuDs[0].tru === true && /khớp trừ lương của web/.test(b.hrm.phieuDs[0].khop), 'D4b. mỗi phiếu HRM tách riêng, ghi khớp với khoản nào của web'); }
{ const cov = [{ id: 2, report_id: 1007, date: N, branch: 'LHP', shift: 'Sáng', absent_id: 8, absent: '8 – Web 8', helper_id: null, helper: null, reason: 'bo_ca', reason_label: 'Bỏ ca', x2: false, hours: 0, deduct_hours: 0, fine: 200000, approved: true }];
  const D = D0([nv(7), nv(8)], cov), W = [w(7, N, 'LHP', 'Sáng')], ca = [hc('007', N, 'LHP', 'Ca Sáng'), hc('008', '2026-11-06', 'LHP', 'Ca Sáng')];
  let B = chay(W, file(ca, [hn('008', N, 'LHP', { ca: 0, phat: 200000 })]), D), b = dongCua(B, N, 8);
  ok(b.kieu === 'nghi' && b.web.phat === 200000 && b.hrm.phat === 200000 && b.tt === 'khop', 'D5. bỏ ca: web phạt 200.000đ, HRM đã tự phạt 200.000đ → khớp, không đòi phiếu');
  B = chay(W, file(ca), D); b = dongCua(B, N, 8);
  ok(b.tt === 'phieu' && /HRM chưa có phiếu phạt 200\.000đ \(bỏ ca\)/.test(b.lechP[0]), 'D6. bỏ ca mà HRM chưa phạt → thiếu phiếu phạt');
  B = chay(W, file(ca, [hn('008', N, 'LHP', { ca: 0, phat: 200000 })], [hp('008', N, 'LHP', true, 200000)]), D); b = dongCua(B, N, 8);
  ok(b.tt === 'lech' && /phạt hai lần/.test(b.lech[0]), 'D7. HRM vừa tự phạt vừa có phiếu phạt → báo phạt hai lần'); }
{ const ca = [hc('007', N, 'LHP', 'Ca Sáng'), hc('008', '2026-11-06', 'LHP', 'Ca Sáng')];
  const B = chay([w(7, N, 'LHP', 'Sáng')], file(ca, [hn('008', N, 'LHP', { ca: 0, phat: 200000 })]), D0([nv(7), nv(8)])), b = dongCua(B, N, 8);
  ok(b && b.kieu === 'khoan' && b.tt === 'lech' && /HRM tự phạt 200\.000đ/.test(b.lech[0]) && /web không phạt/.test(b.lech[0]), 'D8. HRM tự phạt mà web không ghi nghỉ / phạt → báo để xử lý trên HRM'); }
{ const cov = [{ id: 3, report_id: 1007, date: N, branch: 'LHP', shift: 'Sáng', absent_id: 8, absent: '8 – Web 8', helper_id: null, helper: null, reason: 'tu_tim', reason_label: 'Tự tìm người thay', x2: false, hours: 0, deduct_hours: 0, fine: 0, approved: false }];
  const B = chay([w(7, N, 'LHP', 'Sáng')], file([hc('007', N, 'LHP', 'Ca Sáng'), hc('008', '2026-11-06', 'LHP', 'Ca Sáng')]), D0([nv(7), nv(8)], cov)), b = dongCua(B, N, 8);
  ok(b.kieu === 'nghi' && b.tt === 'lech' && /chưa duyệt/.test(b.lech[0]), 'D9. dòng nghỉ chưa duyệt → nhắc duyệt'); }
{ const X = { khoan: [{ id: 5, e: 7, d: N, cs: 'LHP', cong: true, tien: 50000, ly_do: 'mở cửa sớm', by: 'Chủ' }] };
  const B = chay([w(7, N, 'LHP', 'Sáng')], file([hc('007', N, 'LHP', 'Ca Sáng')]), D0([nv(7)]), X), a = dongCua(B, N, 7);
  ok(a.web.cong === 50000 && a.tt === 'phieu' && /nhập tay/.test(a.lechP[0]), 'D10. khoản cộng nhập tay gắn vào dòng của người đó trong ngày');
  const t = a.items.find((i) => i.tay); ok(t && t.k === 'kt:5' && t.lyDo === 'mở cửa sớm' && t.cot === 'cong' && t.tien === 50000 && !a.ghi.some((g) => /mở cửa sớm/.test(g)), 'D10b. phiếu nhập tay mang mã, nội dung để hiện dòng riêng (Sửa / Xoá); không ghi lặp vào ô ghi chú'); }
{ const B = chay([w(7, N, 'LHP', 'Sáng')], file([hc('007', N, 'LHP', 'Ca Sáng')], [], [hp('007', N, 'LHP', true, 30000, 'Vỡ cốc')]), D0([nv(7)])), a = dongCua(B, N, 7);
  ok(a.tt === 'khop' && a.hrm.tru === 30000 && /Vỡ cốc/.test(a.hrm.phieu[0]), 'D11. phiếu anh tự lập trên HRM: hiện ở cột HRM, không tính là lệch');
  ok(a.hrm.phieuDs?.length === 1 && a.hrm.phieuDs[0].ten === 'Vỡ cốc' && a.hrm.phieuDs[0].khop === '', 'D11b. phiếu web không có khoản tương ứng: tách riêng, không ghi khớp'); }

// ---- F. người chấm trực tiếp trên HRM (CHI_XEM): vẫn hiện ca, không báo lệch, không đếm
{ const X = { khoan: [{ id: 6, e: 14, d: N, cs: 'LHP', cong: true, tien: 50000, ly_do: 'thử', by: 'Chủ' }] };
  const W = [w(14, N, 'LHP', 'Sáng'), w(7, N, 'LHP', 'Sáng'), w(12, N, 'ĐK', 'Sáng'), { ...w(99, N, 'HS', 'Sáng'), code: 'nv01' }];
  const B = chay(W, file([hc('014', N, 'LHP', 'Ca Sáng', { vao: '07:19', gio: 5.18 }), hc('007', N, 'LHP', 'Ca Sáng', { vao: '07:19', gio: 5.18 }), hc('NV01', N, 'HS', 'Ca Sáng', { ra: '' , gio: 0 })]), D0([nv(14), nv(7), nv(12), nv(99, { code: 'nv01' })]), X);
  const a = dongCua(B, N, 14), b = dongCua(B, N, 7), c = dongCua(B, N, 12), d = dongCua(B, N, 99), n5 = B.ngay[N];
  ok(a.kieu === 'lam' && a.web.in === '06:45' && a.hrm.vao === '07:19' && a.web.cong === 50000, 'F1. người chấm trực tiếp trên HRM vẫn hiện ca, giờ web, số HRM, khoản cộng');
  ok(a.tt === 'khongso' && !a.lech.length && !a.lechP.length && a.nhan.includes('xem') && /Chấm trực tiếp trên HRM/.test(a.ghi[0]), 'F2. không báo lệch chấm công, không báo thiếu phiếu, có nhãn + ghi chú');
  ok(c.tt === 'khongso' && !c.lech.length && d.tt === 'khongso' && !d.lech.length, 'F3. HRM chưa có ca / thiếu giờ ra của người này cũng không báo (mã viết thường vẫn nhận)');
  ok(b.tt === 'lech' && n5.lech === 1 && n5.phieu === 0 && B.tong.dong === 1 && n5.web.nguoi === 4, 'F4. người khác cùng ca vẫn báo lệch; ngày chỉ đếm dòng của người khác; vẫn tính đủ người của ca');
  ok(CHI_XEM.join() === '12,14,NV01', 'F5. danh sách cố định 3 mã anh chốt 10/12'); }

// ---- G. nút Duyệt ca lệch giờ / lệch lương (hoàn tác được)
{ const W = [w(7, N, 'LHP', 'Sáng')], D = D0([nv(7)]), F1 = file([hc('007', N, 'LHP', 'Ca Sáng', { vao: '07:19', gio: 5.18 })]);
  let B = chay(W, F1, D), r = dongCua(B, N, 7); const k = r.gio?.k;
  ok(r.tt === 'lech' && r.gio && r.gio.duyet === false && r.gio.chu === r.lech[0] && k === khoaDuyet(7, N, 1007, 5.18, 5.75) && k === 'bln:7:20261105:1007:5180575' && /^[a-z0-9]{1,6}(:[0-9]{1,12}){1,4}$/.test(k), 'G1. ca lệch giờ có khoá duyệt (người · ngày · ca · giờ hai bên), đúng dạng máy chủ nhận');
  B = chay(W, F1, D, {}, [k]); r = dongCua(B, N, 7);
  ok(r.tt === 'khop' && !r.lech.length && r.gio.duyet === true && /Giờ tính lương lệch 0,57/.test(r.gio.chu) && B.ngay[N].lech === 0 && B.ngay[N].duyet === 1 && B.tong.dong === 0 && B.tong.duyet === 1 && B.tong.khop === 1, 'G2. đã duyệt: hết là dòng lệch, vẫn giữ chữ để xem, đếm riêng số ca đã duyệt');
  B = chay(W, F1, D); ok(dongCua(B, N, 7).tt === 'lech' && B.tong.duyet === 0, 'G3. hoàn tác (bỏ khoá): đỏ lại như cũ');
  B = chay(W, file([hc('007', N, 'LHP', 'Ca Sáng', { vao: '08:45', gio: 3.75 })]), D, {}, [k]); r = dongCua(B, N, 7);
  ok(r.tt === 'lech' && r.gio.duyet === false && r.gio.k !== k, 'G4. file HRM mới làm ca đó lệch khác đi: dấu duyệt cũ hết hiệu lực, đỏ lại');
  B = chay(W, file([hc('007', N, 'LHP', 'Ca Sáng', { vao: '07:14', gio: 5.27, muc: 25000 })]), D); r = dongCua(B, N, 7);
  ok(r.tt === 'lech' && /^Lương lệch 12\.000đ/.test(r.lech[0]) && r.gio && r.gio.chu === r.lech[0], 'G5. lương lệch từ 10.000đ (giờ lệch dưới nửa tiếng) cũng có nút duyệt');
  B = chay(W, file([hc('007', N, 'LHP', 'Ca Sáng', { ra: '', gio: 0 })]), D, {}, [k]); r = dongCua(B, N, 7);
  ok(r.tt === 'lech' && !r.gio, 'G6. lệch khác (HRM thiếu giờ ra) không có nút duyệt');
  const X = { khoan: [{ id: 7, e: 7, d: N, cs: 'LHP', cong: true, tien: 50000, ly_do: 'thử', by: 'Chủ' }] };
  B = chay(W, F1, D, X, [k]); r = dongCua(B, N, 7); ok(r.tt === 'phieu' && r.lechP.length === 1 && r.gio.duyet, 'G7. duyệt lệch giờ không xoá phần thiếu phiếu: dòng chuyển vàng'); }

// ---- H. số người có mặt theo HRM + người trả ngoài của từng ca × cơ sở (để so định biên)
{ const W = [w(7, N, 'LHP', 'Sáng'), w(8, N, 'LHP', 'Sáng', { tm: true, cash: 100000 }), w(9, N, 'LHP', 'Sáng')];
  const F = file([hc('007', N, 'LHP', 'Ca Sáng'), hc('009', N, 'LHP', 'Ca Sáng', { vao: '', ra: '', gio: 0 }), hc('011', N, 'LHP', 'Ca Sáng'), hc('012', N, 'ĐK', 'Ca chiều', { tg: '12:30 - 17:30', vao: '12:29', ra: '17:31', gio: 5 }),
    hc('013', N, 'HS', 'Full time', { tg: '06:45 - 17:30', vao: '06:40', ra: '17:35', gio: 10 }), hc('007', '2026-11-06', 'LHP', 'Ca Sáng', { ra: '' })]);
  const B = chay(W, F, D0([nv(7), nv(8), nv(9)]));
  ok(B.hrmCo[`${N}|Sáng|LHP`] === 2 && B.tmCo[`${N}|Sáng|LHP`] === 1, 'H1. đếm người có chấm công vào trên HRM (kể cả người web không ghi), không đếm ca HRM chưa chấm công; người trả ngoài đếm riêng');
  ok(B.hrmCo[`${N}|Chiều|ĐK`] === 1 && !B.hrmCo[`${N}|Sáng|ĐK`] && !B.tmCo[`${N}|Chiều|ĐK`], 'H2. đếm theo đúng ca và cơ sở của HRM');
  ok(B.hrmCo[`${N}|Sáng|HS`] === 1 && B.hrmCo[`${N}|Chiều|HS`] === 1 && !B.hrmCo[`${N}|Tối|HS`], 'H3. ca dài trên HRM phủ hai buổi thì tính có mặt ở cả hai ca');
  ok(B.hrmCo['2026-11-06|Sáng|LHP'] === 1, 'H4. đã chấm công vào mà thiếu giờ ra vẫn tính có mặt');
  const B0 = chay(W, null, D0([nv(7), nv(8), nv(9)])); ok(Object.keys(B0.hrmCo).length === 0 && B0.coL === false, 'H5. chưa có file HRM: không có số người theo HRM'); }
{ const W = [w(7, N, 'LHP', 'Sáng'), w(22, N, 'LHP', 'Sáng'), w(22, N, 'LHP', 'Chiều', { in: '12:30', out: '17:30', gio: 5, r: 77, tm: true, cash: 90000 }), w(22, '2026-11-06', 'HS', 'Sáng', { r: 78 })];
  const B = chay(W, file([hc('007', N, 'LHP', 'Ca Sáng'), hc('022', N, 'LHP', 'Ca Sáng', { vao: '07:19', gio: 5.18 }), hc('022', '2026-11-06', 'HS', 'Ca Sáng')]), D0([nv(7), nv(22)])), a = dongCua(B, N, 22, 'Sáng'), b = dongCua(B, '2026-11-06', 22);
  ok(String(KHONG_DB[22]) === 'LHP' && B.hrmCo[`${N}|Sáng|LHP`] === 1 && !B.tmCo[`${N}|Chiều|LHP`] && a.nhan.includes('kdb') && a.tt === 'khongso' && !a.lech.length && !a.gio && a.hrm.vao === '07:19' && /Việc kế toán/.test(a.ghi[0]) && !dongCua(B, N, 7).nhan.includes('kdb'), 'H6. kế toán (mã 22) ở LHP không đếm vào số người so định biên — cả HRM lẫn trả ngoài; vẫn hiện ca và số HRM, có nhãn, KHÔNG báo đỏ dù giờ lệch');
  ok(B.hrmCo['2026-11-06|Sáng|HS'] === 1 && !b.nhan.includes('kdb'), 'H7. cùng người đó ở cơ sở khác (HS) vẫn tính vào định biên như nhân viên'); }
{ const F = file([hc('022', N, 'LHP', 'Ca phát sinh', { tg: '13:00 - 17:00', vao: '13:00', ra: '17:00', gio: 4 }), hc('022', N, 'HS', 'Ca Sáng', { vao: '07:19', gio: 5.18 }), hc('007', N, 'LHP', 'Ca phát sinh', { tg: '13:00 - 17:00', vao: '13:00', ra: '17:00', gio: 4 })]);
  const B = chay([w(22, N, 'HS', 'Sáng')], F, D0([nv(7), nv(22)])), n = B.ngay[N], kt = n.rows.find((r) => r.code === '22' && r.cs === 'LHP'), hs = dongCua(B, N, 22, 'Sáng'), kh = n.rows.find((r) => r.kieu === 'hrm' && r.cs === 'LHP' && r.code !== '22');
  ok(kt && kt.kieu === 'hrm' && kt.tt === 'khongso' && !kt.lech.length && kt.hrm.gio === 4 && kt.nhan.includes('kdb'), 'H8. ca kế toán ở LHP chỉ có trên HRM (web không ghi): vẫn hiện, không báo đỏ');
  ok(hs.tt === 'lech' && hs.gio && kh && kh.tt === 'lech' && /HRM có công, web không ghi/.test(kh.lech[0]) && n.lech === 2, 'H9. ca của người đó ở HS vẫn so và báo lệch như nhân viên; người khác có công HRM mà web không ghi vẫn báo đỏ'); }

// ---- I. nút "Thử việc, không lương" ở ca web có mà HRM chưa có (hoàn tác được)
{ const M = '2026-11-06', W = [w(7, N, 'LHP', 'Sáng'), w(7, M, 'LHP', 'Sáng', { r: 5 }), w(8, N, 'LHP', 'Sáng')], D = D0([nv(7), nv(8)]);
  const F = file([hc('007', M, 'LHP', 'Ca Sáng'), hc('008', N, 'LHP', 'Ca Sáng', { vao: '07:19', gio: 5.18 })]);
  let B = chay(W, F, D), r = dongCua(B, N, 7); const k = r.thu?.k, kg = dongCua(B, N, 8).gio.k;
  ok(r.tt === 'lech' && /HRM chưa có ca này/.test(r.lech[0]) && r.thu.chu === r.lech[0] && r.thu.duyet === false && k === khoaThu(7, N, 1007) && k === 'blt:7:20261105:1007' && /^[a-z0-9]{1,6}(:[0-9]{1,12}){1,4}$/.test(k) && r.web.luong === 115000, 'I1. ca web có mà HRM chưa có: có khoá thử việc (người · ngày · ca), đúng dạng máy chủ nhận');
  ok(!dongCua(B, N, 8).thu && !dongCua(B, M, 7).thu && !r.gio, 'I2. ca lệch giờ / ca khớp không có nút thử việc; ca HRM chưa có không có nút duyệt lệch giờ');
  B = chay(W, F, D, {}, [k]); r = dongCua(B, N, 7);
  ok(r.tt === 'khongso' && !r.lech.length && r.thu.duyet === true && r.nhan.includes('tv') && /Ngày thử việc — không lương/.test(r.ghi[0]) && r.web.luong === 0 && r.web.luongGoc === 115000 && r.web.gio === 5.75, 'I3. đã bấm: hết lệch, nhãn thử việc, lương web của ca về 0 (giữ số gốc), giờ vẫn ghi');
  ok(B.ngay[N].lech === 1 && B.ngay[N].thu === 1 && B.tong.thu === 1 && B.tong.dong === 1 && B.ngay[N].web.tien === 115000 && dongCua(B, N, 8).tt === 'lech', 'I4. đếm riêng ca thử việc; tổng lương web của ngày không cộng ca đó; dòng lệch giờ của người khác không đổi');
  B = chay(W, F, D, {}, [kg]); ok(dongCua(B, N, 7).tt === 'lech' && dongCua(B, N, 7).web.luong === 115000 && dongCua(B, N, 8).gio.duyet === true && B.tong.thu === 0, 'I5. hoàn tác (bỏ khoá): đỏ lại, lương về như cũ; khoá duyệt lệch giờ không lẫn sang');
  { const B1 = chay(W, F, D, {}, [k]), kk = `${N}|Sáng|LHP`; ok(B1.tvCo[kk] === 1 && B1.hrmCo[kk] === 1 && !B.tvCo[kk] && !chay(W, F, D).tvCo[kk], 'I8. ca đã tích thử việc tính là có mặt khi so định biên (đếm riêng, cộng với số HRM); chưa tích / hoàn tác thì không tính'); }
  const X = { khoan: [{ id: 8, e: 7, d: N, cs: 'LHP', cong: true, tien: 50000, ly_do: 'thử', by: 'Chủ' }] };
  B = chay(W, F, D, X, [k]); r = dongCua(B, N, 7); ok(r.tt === 'phieu' && r.lechP.length === 1 && r.thu.duyet && r.web.cong === 50000, 'I6. phần thiếu phiếu của ca thử việc giữ nguyên: dòng chuyển vàng');
  const W2 = [w(14, N, 'LHP', 'Sáng'), w(14, M, 'LHP', 'Sáng', { r: 6 }), w(9, N, 'LHP', 'Sáng')];
  B = chay(W2, file([hc('014', M, 'LHP', 'Ca Sáng'), hc('007', M, 'LHP', 'Ca Sáng')]), D0([nv(14), nv(9)]));
  ok(!dongCua(B, N, 14).thu && dongCua(B, N, 14).tt === 'khongso' && !dongCua(B, N, 9).thu && dongCua(B, N, 9).hrmVi === 'ngoai', 'I7. người chấm trực tiếp trên HRM và người không có trong file HRM: không có nút thử việc'); }

// ---- I9. nút "Nghỉ việc, không lương" (anh Tiến 10/12: người nghỉ việc có đi làm, không lương, vẫn tính định biên — không phải thử việc)
{ const W = [w(7, N, 'LHP', 'Sáng'), w(7, '2026-11-06', 'LHP', 'Sáng', { r: 5 }), w(7, '2026-11-07', 'LHP', 'Sáng', { r: 6 }), w(8, N, 'LHP', 'Sáng')], D = D0([nv(7), nv(8)]);
  const F = file([hc('008', N, 'LHP', 'Ca Sáng'), hc('007', '2026-11-08', 'LHP', 'Ca Sáng')]), kv = khoaNghiViec(7, N, 1007), kk = `${N}|Sáng|LHP`;
  let B = chay(W, F, D), r = dongCua(B, N, 7);
  ok(r.nv && r.nv.k === kv && kv === 'blv:7:20261105:1007' && /^[a-z0-9]{1,6}(:[0-9]{1,12}){1,4}$/.test(kv) && r.nv.duyet === false && r.nv.chu === r.lech[0] && !dongCua(B, N, 8).nv, 'I9a. ca web có mà HRM chưa có: có khoá nghỉ việc riêng (đúng dạng máy chủ nhận); ca khớp không có');
  B = chay(W, F, D, {}, [kv, khoaNghiViec(7, '2026-11-06', 5), khoaNghiViec(7, '2026-11-07', 6)]); r = dongCua(B, N, 7);
  ok(r.tt === 'khongso' && !r.lech.length && r.nv.duyet && r.nhan.includes('nv') && !r.nhan.includes('tv') && /Nghỉ việc — có đi làm, không lương/.test(r.ghi[0]) && r.web.luong === 0 && r.web.luongGoc === 115000, 'I9b. đã bấm: hết lệch, nhãn nghỉ việc (không phải thử việc), lương web của ca về 0');
  ok(B.nvCo[kk] === 1 && B.hrmCo[kk] === 1 && !B.tvCo[kk] && B.tong.nv === 3 && B.tong.thu === 0 && dongCua(B, '2026-11-07', 7).nv.duyet, 'I9c. vẫn tính có mặt khi so định biên; không giới hạn 2 ca như thử việc; đếm riêng');
  B = chay(W, F, D, {}, [kv, khoaThu(7, N, 1007)]); r = dongCua(B, N, 7);
  ok(r.thu.duyet && !r.nv.duyet && r.nhan.filter((x) => x === 'tv' || x === 'nv').join() === 'tv' && !B.nvCo[kk] && B.tvCo[kk] === 1, 'I9d. đã tích thử việc thì không tính thêm nghỉ việc (chỉ một trong hai)');
  const F0 = file([hc('008', N, 'LHP', 'Ca Sáng')]);   // người 7 không có trong file HRM (đã nghỉ việc, HRM không có)
  B = chay(W, F0, D); r = dongCua(B, N, 7); ok(r.hrmVi === 'ngoai' && r.nv && !r.nv.duyet && !r.thu && !B.nvCo[kk], 'I9e. người không có trong file HRM: có nút nghỉ việc (không có nút thử việc), chưa bấm thì chưa tính định biên');
  B = chay(W, F0, D, {}, [kv]); r = dongCua(B, N, 7); ok(r.nv.duyet && r.nhan.includes('nv') && r.web.luong === 0 && B.nvCo[kk] === 1, 'I9f. người không có trong file HRM, đã bấm nghỉ việc: nhãn nghỉ việc, lương 0, tính định biên'); }

// ---- K. mỗi nhân viên chỉ được tích thử việc 2 ca (anh Tiến 10/12)
{ const d1 = '2026-11-02', d2 = '2026-11-03', d3 = '2026-11-04', W = [w(7, d1, 'LHP', 'Sáng', { r: 11 }), w(7, d2, 'LHP', 'Sáng', { r: 12 }), w(7, d3, 'LHP', 'Sáng', { r: 13 }), w(8, d1, 'LHP', 'Sáng', { r: 11 })], D = D0([nv(7), nv(8)]);
  const F = file([hc('007', '2026-11-08', 'LHP', 'Ca Sáng'), hc('008', '2026-11-08', 'LHP', 'Ca Sáng')]), k = (d, r) => khoaThu(7, d, r);
  let B = chay(W, F, D, {}, [k(d1, 11)]);
  ok(THU_TOI_DA === 2 && dongCua(B, d2, 7).thu.het === false && dongCua(B, d2, 7).thu.da === 1 && dongCua(B, d1, 7).thu.duyet, 'K1. mới tích 1 ca: ca khác của người đó vẫn còn nút');
  B = chay(W, F, D, {}, [k(d1, 11), k(d2, 12)]); const c = dongCua(B, d3, 7);
  ok(c.thu.het === true && c.thu.da === 2 && c.tt === 'lech' && /HRM chưa có ca này/.test(c.lech[0]) && dongCua(B, d1, 7).thu.het === false && dongCua(B, d1, 8).thu.het === false && B.tong.thu === 2, 'K2. đã tích 2 ca: ca thứ ba của người đó hết nút, vẫn báo đỏ; ca đã tích vẫn hoàn tác được; người khác không ảnh hưởng');
  B = chay(W, F, D, {}, [k(d1, 11)], { 7: 1 });
  ok(dongCua(B, d2, 7).thu.het === true && dongCua(B, d2, 7).thu.da === 2 && dongCua(B, d1, 8).thu.het === false, 'K3. tính cả ca thử việc đã tích ở tháng liền kề');
  B = chay(W, file([hc('007', '2026-11-08', 'LHP', 'Ca Sáng'), hc('007', d1, 'LHP', 'Ca Sáng'), hc('008', '2026-11-08', 'LHP', 'Ca Sáng')]), D, {}, [k(d1, 11), k(d2, 12)]);
  ok(dongCua(B, d3, 7).thu.het === false && dongCua(B, d3, 7).thu.da === 1, 'K4. ca đã tích mà sau đó HRM có ca rồi (dấu hết tác dụng) thì không tính vào 2 ca'); }

// ---- J. ca phát sinh anh thêm tay trên HRM: khung giờ in trong file ngắn (phần lố sau ca) nhưng chấm công 12:30 – 14:30, HRM trả 2 giờ → KHÔNG được bỏ như ca phát sinh rất ngắn
{ const W = [w(7, N, 'LHP', 'Sáng'), w(7, N, 'LHP', 'Chiều', { in: '12:30', out: '14:30', gio: 2, r: 88 })], D = D0([nv(7)]);
  const ps = (o) => hc('007', N, 'LHP', 'Ca phát sinh', o);
  let B = chay(W, file([hc('007', N, 'LHP', 'Ca Sáng', { vao: '06:22', ra: '12:46' }), ps({ tg: '12:30 - 12:46', vao: '12:30', ra: '14:30', gio: 2 }), ps({ tg: '06:22 - 06:45', vao: '06:22', ra: '06:45', gio: 0.38 })]), D), c = dongCua(B, N, 7, 'Chiều');
  ok(c.kieu === 'lam' && c.hrm && c.hrm.vao === '12:30' && c.hrm.ra === '14:30' && c.hrm.gio === 2 && c.tt === 'khop' && !c.lech.length && B.ngay[N].rows.length === 2, 'J1. ca thêm tay 12:30 – 14:30 (khung in trong file chỉ 16 phút) ghép đúng với ca Chiều của web; ca phát sinh 23 phút đầu giờ vẫn bỏ');
  B = chay(W, file([hc('007', N, 'LHP', 'Ca Sáng'), ps({ tg: '12:30 - 12:46', vao: '12:30', ra: '12:46', gio: 0.27 })]), D); c = dongCua(B, N, 7, 'Chiều');
  ok(c.tt === 'lech' && /HRM chưa có ca này/.test(c.lech[0]), 'J2. ca phát sinh ngắn thật (16 phút) vẫn bỏ → ca Chiều web vẫn báo HRM chưa có ca');
  B = chay([w(7, N, 'LHP', 'Sáng')], file([hc('007', N, 'LHP', 'Ca Sáng'), ps({ tg: '12:30 - 12:40', vao: '12:30', ra: '14:30', gio: 2 })]), D); const h = B.ngay[N].rows.find((r) => r.kieu === 'hrm');
  ok(h && h.ca === 'Chiều' && h.hrm.gio === 2 && /HRM có công, web không ghi đi làm/.test(h.lech[0]), 'J3. HRM thêm ca 2 giờ mà web không có ca đó → hiện dòng "HRM có, web không" (trước bị bỏ qua)'); }

// ---- L. nút Chốt (đã sửa trên HRM, chờ tải file — dấu tạm theo file đang lưu) + khoá Đồng ý thừa (anh Tiến 10/12)
{ const W = [w(7, N, 'LHP', 'Sáng'), w(8, N, 'LHP', 'Sáng'), w(9, N, 'LHP', 'Sáng')], D = D0([nv(7), nv(8), nv(9)]), RE = /^[a-z0-9]{1,6}(:[0-9]{1,12}){1,4}$/, kk = `${N}|Sáng|LHP`;
  const F = file([hc('008', N, 'LHP', 'Ca Sáng', { vao: '07:19', gio: 5.18 }), hc('009', N, 'LHP', 'Ca Sáng'), hc('007', '2026-11-06', 'LHP', 'Ca Sáng')]);
  let B = chay(W, F, D), r = dongCua(B, N, 7); const k7 = r.chot?.k, k8 = dongCua(B, N, 8).chot?.k;
  ok(k7 === khoaChot({ e: 7, d: N, ca: 'Sáng', cs: 'LHP', kieu: 'lam' }, '0') && k7 === 'blc:7:20261105:111:0' && RE.test(k7) && k8 && k8 !== k7 && r.chot.duyet === false && !dongCua(B, N, 9).chot && !B.tong.chot, 'L1. dòng đỏ có khoá Chốt (người · ngày · ca-cơ sở · dấu giờ file), đúng dạng máy chủ nhận; dòng khớp không có');
  B = chay(W, F, D, {}, [k7]); r = dongCua(B, N, 7);
  ok(r.tt === 'chot' && !r.lech.length && /HRM chưa có ca này/.test(r.lechC[0]) && r.chot.duyet && B.ngay[N].lech === 1 && B.ngay[N].chot === 1 && B.tong.chot === 1 && B.tong.dong === 2 && chay(W, F, D).tong.dong === 3 && dongCua(B, N, 8).tt === 'lech', 'L2. đã Chốt: không còn tính là dòng lệch, chữ lệch giữ lại để xem, đếm riêng; dòng khác không đổi');
  ok(B.chCo[kk] === 1 && B.hrmCo[kk] === 2 && !chay(W, F, D).chCo[kk] && !chay(W, F, D, {}, [k8]).chCo[kk], 'L3. ca HRM chưa có mà anh đã Chốt: tạm tính là có mặt khi so định biên; người HRM đã có chấm công thì không đếm hai lần');
  const T2 = tepSo('2026-12-10 15:21:33'); B = chay(W, F, D, {}, [k7], {}, T2); r = dongCua(B, N, 7);
  ok(T2 === '261210152133' && tepSo('') === '0' && r.tt === 'lech' && r.chot.duyet === false && r.chot.k === `blc:7:20261105:111:${T2}` && RE.test(r.chot.k) && !B.tong.chot, 'L4. tải file HRM mới (dấu giờ khác): dấu Chốt cũ tự hết, dòng còn lệch thì đỏ lại');
  ok(dongCua(chay(W, F, D, {}, [r.chot.k], {}, T2), N, 7).tt === 'chot', 'L5. Chốt lại theo file mới thì lại hết lệch');
  const X = { khoan: [{ id: 8, e: 9, d: N, cs: 'LHP', cong: true, tien: 50000, ly_do: 'thử', by: 'Chủ' }] }; B = chay(W, F, D, X); r = dongCua(B, N, 9); const k9 = r.chot?.k;
  ok(r.tt === 'phieu' && k9 && (r = dongCua(chay(W, F, D, X, [k9]), N, 9)).tt === 'chot' && !r.lechP.length && r.lechPC.length === 1, 'L6. dòng vàng (thiếu phiếu) cũng Chốt được');
  ok(!dongCua(chay(W, null, D), N, 7).chot && RE.test(khoaChot({ e: null, code: 'TV12', d: N, ca: '', cs: 'XX', kieu: 'khoan' }, T2)), 'L7. chưa có file HRM thì không có nút Chốt; mã có chữ vẫn ra khoá đúng dạng');
  // Chốt theo HRM (HRM đúng, để nguyên): khoá riêng, giữ cả khi tải file mới; số giờ đổi thì phải chốt lại
  { const B0 = chay(W, F, D), r7 = dongCua(B0, N, 7), r8 = dongCua(B0, N, 8), h7 = r7.chot.kh, h8 = r8.chot.kh;
    ok(h7 === 'blh:7:20261105:111:575' && h8 === `blh:8:20261105:111:${518 * 10000 + 575}` && h8 === khoaChotHrm(r8) && RE.test(h7) && RE.test(h8) && r7.chot.theo === '' && r7.chot.kd === r7.chot.k, 'L9. mỗi dòng đỏ có thêm khoá Chốt theo HRM (người · ngày · ca-cơ sở · giờ HRM + giờ web), đúng dạng máy chủ nhận');
    let B1 = chay(W, F, D, {}, [h7, h8], {}, T2), a = dongCua(B1, N, 7), b = dongCua(B1, N, 8);
    ok(a.tt === 'chot' && a.chot.theo === 'hrm' && a.chot.kd === h7 && b.tt === 'chot' && b.chot.theo === 'hrm' && B1.ngay[N].chot === 2 && B1.ngay[N].chotH === 2 && B1.tong.chotH === 2 && !B1.ngay[N].lech, 'L10. Chốt theo HRM: hết lệch, đếm riêng, và GIỮ cả khi tải file mới (dấu giờ file khác)');
    ok(!B1.chCo[kk] && chay(W, F, D, {}, [k7]).ngay[N].chotH === 0 && dongCua(chay(W, F, D, {}, [k7]), N, 7).chot.theo === 'web', 'L11. Chốt theo HRM ở ca HRM không có: KHÔNG tính người đó có mặt khi so định biên (HRM đúng = không đi làm); Chốt theo web thì tính');
    const F2 = file([hc('008', N, 'LHP', 'Ca Sáng', { vao: '07:49', gio: 4.68 }), hc('009', N, 'LHP', 'Ca Sáng'), hc('007', '2026-11-06', 'LHP', 'Ca Sáng')]); B1 = chay(W, F2, D, {}, [h8]);
    ok(dongCua(B1, N, 8).tt === 'lech' && dongCua(B1, N, 8).chot.kh !== h8, 'L12. file mới mà giờ HRM của ca đó đổi: dấu Chốt theo HRM cũ hết hiệu lực, đỏ lại để anh xem'); }
  ok(khoaThua(N, 'Chiều', 'LHP', 1) === 'bld:20261105:2:1:1' && RE.test(khoaThua(N, 'Tối', 'LLB', 3)) && khoaThua(N, 'Chiều', 'LHP', 2) !== khoaThua(N, 'Chiều', 'LHP', 1), 'L8. khoá Đồng ý thừa theo ngày · ca · cơ sở · số người thừa (số thừa đổi thì phải đồng ý lại)');
  ok(khoaThua(N, 'Sáng', 'LHP', -1) === 'bld:20261105:1:1:1001' && khoaThua(N, 'Sáng', 'LHP', -2) === 'bld:20261105:1:1:1002' && khoaThua(N, 'Sáng', 'LHP', -1) !== khoaThua(N, 'Sáng', 'LHP', 1) && RE.test(khoaThua(N, 'Tối', 'LLB', -3)), 'L13. khoá Đồng ý thiếu: riêng với khoá thừa, theo số người thiếu'); }

// ---- E. gom theo ngày: thứ tự ca → cơ sở, tổng giờ
{ const W = [w(7, N, 'ĐK', 'Tối', { in: '17:30', out: '23:00', gio: 5.5, r: 3 }), w(8, N, 'LHP', 'Tối', { in: '17:30', out: '23:00', gio: 5.5, r: 4 }), w(9, N, 'HS', 'Sáng'), w(7, '2026-11-06', 'LHP', 'Sáng', { r: 5 }), w(7, '2026-12-01', 'LHP', 'Sáng', { r: 6 })];
  const B = chay(W, null, D0([nv(7), nv(8), nv(9)])), n5 = B.ngay[N];
  ok(n5.rows.map((r) => `${r.ca}${r.cs}`).join(',') === 'SángHS,TốiLHP,TốiĐK' && Object.keys(B.ngay).length === 2 && !B.ngay['2026-12-01'], 'E1. xếp Sáng → Chiều → Tối, trong ca theo LHP · ĐK · HS · LL · LLB; bỏ ngày ngoài tháng');
  ok(n5.web.nguoi === 3 && Math.abs(n5.web.gio - 16.75) < 1e-9, 'E2. tổng người và giờ web của ngày'); }

// ---- K. người ca dài (Full time tối 15:00–23:00) được đếm vào ca Chiều nhưng dòng nằm ở ca Tối → kê ở ca Chiều (anh Tiến 10/12)
{ const B = chay([w(7, N, 'LHP', 'Chiều', { in: '12:30', out: '17:30', gio: 5 }), w(11, N, 'LHP', 'Tối', { ft: true, in: '15:00', out: '23:00', gio: 8 })],
    file([hc('007', N, 'LHP', 'Ca chiều', { vao: '12:30', ra: '17:30', gio: 5 }), hc('011', N, 'LHP', 'Full time ca tối', { ft: true, vao: '15:00', ra: '23:00', gio: 8, luong: 250000 })]), D0([nv(7), nv(11)]));
  const k = B.caDai[`${N}|Chiều|LHP`] || [];
  ok(B.hrmCo[`${N}|Chiều|LHP`] === 2 && k.length === 1 && k[0].ma === '11' && k[0].tenCa === 'Full time ca tối' && k[0].vao === '15:00' && k[0].ra === '23:00' && k[0].caHien === 'Tối', 'K1. ca Chiều kê người Full time tối được đếm định biên, dòng lương ở Ca Tối');
  ok(!B.caDai[`${N}|Tối|LHP`] && !(B.caDai[`${N}|Chiều|LHP`] || []).some((p) => p.ma === '7'), 'K2. người đã có dòng ở ca đó thì không kê thêm'); }

// ---- N. Theo nhân viên: gom cả tháng theo người, Chênh bỏ phụ cấp ca, hàng lọc (anh Tiến 10/12)
{ const M = '2026-11-06', D = D0([nv(7), nv(8), nv(9), nv(11)]);
  const W = [w(7, N, 'LHP', 'Sáng'), w(7, M, 'LHP', 'Sáng', { r: 5 }), w(8, N, 'LHP', 'Sáng'), w(9, N, 'LHP', 'Sáng'), w(11, N, 'LHP', 'Tối', { ft: true, in: '17:30', out: '23:00', gio: 5.5 })];
  const F = file([hc('007', N, 'LHP', 'Ca Sáng', { pc: 25000 }), hc('007', M, 'LHP', 'Ca Sáng', { pc: 25000, muon: 12000 }), hc('008', N, 'LHP', 'Ca Sáng', { vao: '07:30', gio: 5, pc: 25000 }), hc('011', N, 'LHP', 'Ca tối', { ft: true, vao: '17:30', ra: '23:00', gio: 5.5, luong: 171875 })], [], [hp('008', N, 'LHP', true, 30000, 'Vỡ cốc')]);
  const B = chay(W, F, D), T = theoNhanVien(B), p = (e) => T.find((x) => x.e === e);
  const a = p(7);
  ok(T.map((x) => x.code).join() === '7,8,9,11' && a.rows.length === 2 && a.w.ca === 2 && Math.abs(a.w.gio - 11.5) < 1e-9 && a.w.luong === 230000 && a.h.ca === 2 && a.h.luong === 230000 && a.h.pc === 50000 && a.h.phat === 12000, 'N1. gom cả tháng theo người (2 ngày), cộng web / HRM, phụ cấp ca để riêng');
  ok(a.chenh === -12000 && a.tt === 'khop', 'N2. Chênh = HRM (không tính phụ cấp ca) − web: chỉ còn 12.000đ HRM phạt đi muộn');
  ok(p(8).h.tru === 30000 && p(8).tt === 'lech' && p(8).chenh === 100000 - 30000 - 115000, 'N3. người lệch giờ có phiếu trừ HRM: tt lệch, Chênh tính cả phiếu trừ');
  ok(p(9).h.co === false && p(9).chenh === null, 'N4. người không có trong file HRM: không tính Chênh');
  ok(p(11).nhan.includes('ft') && p(11).chenh === null, 'N5. người lương tháng: không tính Chênh');
  const L = (o) => locNhanVien(T, o).map((x) => x.code).join();
  ok(L({}) === '7,8,9,11' && L({ hPhat: 'co' }) === '7' && L({ hTru: 'co' }) === '8' && L({ hTru: 'khong' }) === '7,9,11' && L({ pc: 'co' }) === '7,8' && L({ pc: 'khong' }) === '9,11', 'N6. lọc Phạt / Trừ / Phụ cấp ca: Có / Không có');
  ok(L({ chenh: 'lech' }) === '7,8' && L({ chenh: 'it' }) === '7,8' && L({ chenh: 'nhieu' }) === '' && L({ viec: 'lech' }) === '8' && L({ viec: 'khop' }) === '7,9,11', 'N7. lọc Chênh (từ 10.000đ, bỏ người không tính được) và Còn việc');
  ok(L({ q: 'web 8' }) === '8' && L({ q: '11' }) === '11' && L({ hPhat: 'co', viec: 'lech' }) === '', 'N8. tìm theo mã / tên; các ô lọc cùng lúc'); }

// ---- Q. Quên check-in / check-out (anh Tiến 11/12: phạt 20.000đ một lần, đọc từ cột "Phạt Quên checkin / checkout" của Lương theo ca)
{ const M = '2026-11-06', D = D0([nv(7), nv(8)]);
  const F = file([hc('007', N, 'LHP', 'Ca Sáng', { qi: 20000 }), hc('007', M, 'LHP', 'Ca Sáng', { qi: 20000, qo: 20000, muon: 3000 }), hc('008', N, 'LHP', 'Ca Sáng')]);
  const B = chay([w(7, N, 'LHP', 'Sáng'), w(7, M, 'LHP', 'Sáng', { r: 5 }), w(8, N, 'LHP', 'Sáng')], F, D), T = theoNhanVien(B), p = (e) => T.find((x) => x.e === e);
  const r7 = B.ngay[M].rows.find((r) => r.e === 7);
  ok(F.coQuen === true && B.coQuen === true && r7.hrm.qi === 20000 && r7.hrm.qo === 20000 && r7.hrm.phat === 43000, 'Q1. đọc riêng phạt quên check-in / check-out của từng ca (vẫn nằm trong tổng Phạt HRM)');
  ok(p(7).h.qi === 2 && p(7).h.qo === 1 && p(7).h.qTien === 60000 && p(8).h.qi + p(8).h.qo === 0 && p(8).h.qTien === 0, 'Q2. theo nhân viên: đếm số lần quên check-in, quên check-out và tiền phạt cả tháng');
  const L = (o) => locNhanVien(T, o).map((x) => x.code).join();
  ok(L({ quen: 'co' }) === '7' && L({ quen: 'khong' }) === '8', 'Q3. lọc Quên CC: Có / Không có');
  const Fc = docLuongHrm({ 'Lương theo ca': [DAU_CA.filter((x) => !/Quên/.test(x)), hc('007', N, 'LHP', 'Ca Sáng').filter((_, i) => i !== 20 && i !== 21)] });
  ok(Fc.coQuen === false && Fc.ca[0].qi === 0 && Fc.ca[0].qo === 0, 'Q4. file không có cột quên chấm công: coQuen = false (trang nhắc tải lại file)'); }

// ---- R. Thẻ "Phiếu sẽ tải" (anh Tiến 11/12): mọi phiếu HRM chưa có, đã tích / chưa tích / chưa tính được tiền
{ const { dsPhieu, locPhieu, tongPhieu } = await import('../docs/js/bln_cuoi.js');
  const P = { hrm: [{ code: '7', name: 'A', items: [{ k: 'x2:1', loai: 'x2', date: '2026-11-05', branch: 'LHP' }, { k: 'tc:1', loai: 'tc', date: '2026-11-03', branch: 'ĐK' }, { k: 'tru:1', loai: 'tru', date: '2026-11-04', branch: 'LHP' }, { k: 'phat:1', loai: 'phat', date: '2026-11-06', branch: 'HS' }] }] };
  const T = new Map([['x2:1', { tien: 115000, gc: 'x2', laCong: true, trang: 'chua' }], ['tc:1', { tien: 12500, gc: 'tc', laCong: true, trang: 'chua' }], ['tru:1', { tien: null, gc: 'tru', laCong: false, trang: 'thieu', vi: 'chưa có số tiền' }], ['phat:1', { tien: 200000, gc: 'p', laCong: false, trang: 'co' }]]);
  const { ds, daCo } = dsPhieu(P, T, new Set(['dx2:1', 'dtru:1']));
  ok(ds.map((x) => x.k).join() === 'tc:1,tru:1,x2:1' && daCo === 1 && ds.find((x) => x.k === 'x2:1').tich && !ds.find((x) => x.k === 'tc:1').tich && ds.find((x) => x.k === 'tru:1').thieu, 'R1. dsPhieu: bỏ phiếu HRM đã có (chỉ đếm), xếp theo ngày, biết đã tích / chưa tính được tiền');
  const t = tongPhieu(ds);
  ok(t.vao === 1 && t.cong === 115000 && t.tru === 0 && t.tich === 2, 'R2. vào file chỉ phiếu đã tích và có tiền (phiếu đã tích mà chưa có tiền không vào)');
  ok(locPhieu(ds, { tt: 'chua' }).map((x) => x.k).join() === 'tc:1' && locPhieu(ds, { tt: 'thieu' }).map((x) => x.k).join() === 'tru:1' && locPhieu(ds, { loai: 'tc' }).length === 1 && locPhieu(ds, { cs: 'LHP' }).length === 2 && locPhieu(ds, { q: 'a' }).length === 3, 'R3. lọc theo trạng thái / loại / chi nhánh / tên'); }

// ---- S. Ca chỉ có trên HRM mà anh đã "Chốt theo HRM" cũng tính phụ cấp thông ca (anh Tiến 11/12, cách 1)
{ const W = [w(7, N, 'LHP', 'Tối', { in: '17:30', out: '23:00', gio: 5.5, r: 501 })], D = D0([nv(7)]);
  const F = file([hc('007', N, 'LHP', 'Ca tối', { vao: '17:30', ra: '23:00', gio: 5.5 }), hc('007', N, 'HS', 'Ca Sáng', { vao: '06:34', ra: '12:30', gio: 5.75 })]);
  const hai = (W, F, D, duyet = [], tc0 = []) => { const P0 = phieuHrm(D, { thong_ca: tc0 }), T = (P) => phieuTrangThai(P, F).T;
    const B0 = bangLuongNgay({ W, L: F, D, P: P0, T: T(P0), thang: '2026-11', duyet, thuKhac: {} }), tc = thongCaChotHrm(B0, W, tc0);
    const P = tc === tc0 ? P0 : phieuHrm(D, { thong_ca: tc }); return { B0, tc, P, tcs: P.hrm.flatMap((p) => p.items).filter((i) => i.loai === 'tc') }; };
  const B0 = chay(W, F, D), rh = B0.ngay[N].rows.find((x) => x.kieu === 'hrm'), kh = rh?.chot?.kh;
  ok(rh && rh.cs === 'HS' && kh && !B0.caChotHrm.length && thongCaChotHrm(B0, W, []).length === 0, 'S1. ca chỉ có trên HRM chưa Chốt theo HRM: không tính thông ca');
  let x = hai(W, F, D, [kh]);
  ok(x.B0.caChotHrm.length === 1 && x.tc.length === 1 && x.tc[0].ca.length === 2 && x.tc[0].ca[0].branch === 'HS' && x.tc[0].ca[1].report_id === 501, 'S2. đã Chốt theo HRM: ghép ca HRM với ca web cùng ngày, xếp theo giờ vào');
  ok(x.tcs.length === 2 && x.tcs.every((i) => i.tien === 12500) && x.tcs.map((i) => i.branch).sort().join() === 'HS,LHP' && x.tcs.some((i) => i.k === `tc:7:20261105:90000031`) && x.tcs.some((i) => i.k === 'tc:7:20261105:501'), 'S3. ra 2 phiếu thông ca 12.500đ, mỗi chi nhánh một phiếu, khoá ổn định');
  const FL = file([hc('007', N, 'LHP', 'Ca tối', { vao: '17:30', ra: '23:00', gio: 5.5 }), hc('007', N, 'LLB', 'Ca Sáng', { vao: '06:34', ra: '12:30', gio: 5.75 })]), kl = chay(W, FL, D).ngay[N].rows.find((r) => r.kieu === 'hrm')?.chot?.kh;
  ok(!kl || hai(W, FL, D, [kl]).tcs.length === 0, 'S4. ca HRM ở Lela Box: không tính thông ca');
  const FS = file([hc('007', N, 'LHP', 'Ca tối', { vao: '17:30', ra: '23:00', gio: 5.5 }), hc('007', N, 'LHP', 'Ca Sáng', { vao: '06:34', ra: '12:30', gio: 5.75 })]), ks = chay(W, FS, D).ngay[N].rows.find((r) => r.kieu === 'hrm')?.chot?.kh;
  x = hai(W, FS, D, [ks]); ok(x.tc.length === 1 && x.tcs.length === 0, 'S5. cùng chi nhánh 2 ca: HRM tự cộng, web không ra phiếu thông ca');
  const FN = file([hc('007', N, 'LHP', 'Ca tối', { vao: '17:30', ra: '23:00', gio: 5.5 }), hc('007', N, 'HS', 'Ca Sáng', { vao: '10:30', ra: '12:30', gio: 2 })]), kn = chay(W, FN, D).ngay[N].rows.find((r) => r.kieu === 'hrm')?.chot?.kh;
  ok(hai(W, FN, D, [kn]).tcs.length === 0, 'S6. tổng chưa đủ 8 tiếng: không có phụ cấp');
  const tc0 = [{ employee_id: 7, date: N, ca: [{ report_id: 501, shift: 'Tối', branch: 'LHP', in: '17:30', out: '23:00', gio: 5.5 }, { report_id: 502, shift: 'Chiều', branch: 'ĐK', in: '12:30', out: '17:30', gio: 5 }] }, { employee_id: 9, date: N, ca: [] }];
  x = hai(W, F, D, [kh], tc0);
  ok(x.tc.length === 2 && x.tc.find((t) => t.employee_id === 7).ca.length === 3 && x.tcs.length === 3 && x.tcs.every((i) => i.tien === 20000) && x.tc.some((t) => t.employee_id === 9), 'S7. ngày đã có thông ca trên web: thêm ca HRM vào (3 chi nhánh → 20.000đ / ca), người khác giữ nguyên');
  ok(thongCaChotHrm(B0, W, tc0) === tc0 && thongCaChotHrm(null, W, tc0) === tc0, 'S8. không có ca nào cần thêm: trả lại đúng danh sách cũ (trang không phải tính lại)'); }

// ---- T. 16/12 chi tiết HRM từng ca sang dòng bảng (khung Máy sửa trên HRM + trang này) và ô đỏ "quên giờ" của ngày
{ const dauCt = [...DAU_CA, 'Số giờ đi muộn', 'Nguồn', 'Người sửa', 'Ngày sửa', 'Lý do chỉnh sửa'];
  const r1 = [...hc('007', N, 'LHP', 'Ca Sáng', { vao: '07:01', gio: 5.48 }), '0:16:00', 'Nhân viên tự chấm công', null, null, null];
  const r2 = [...hc('008', N, 'LHP', 'Ca Sáng', { ra: '' }), '0:00:00', 'Quản lý bổ sung chấm công - Nhân viên quên checkout', 'Quản Lý Ba', '06/11/2026', 'quên'];
  r2[11] = 'Ca phát sinh';
  const L = docLuongHrm({ 'Lương theo ca': [dauCt, r1, r2], 'Lương theo ngày': [DAU_NGAY], 'Phiếu cộng tiền, trừ tiền': [DAU_PH] });
  const B = chay([w(7, N, 'LHP', 'Sáng'), w(8, N, 'LHP', 'Sáng')], L, D0([nv(7), nv(8)])), a = dongCua(B, N, 7), b = dongCua(B, N, 8);
  ok(a?.hrm && a.hrm.tg === '06:45 - 12:30' && a.hrm.ps === false && a.hrm.thuc === L.ca[0].thuc && a.hrm.ct?.muon === 16 && a.hrm.ct.nguon === 'Nhân viên tự chấm công',
    `T1. dòng có ca HRM mang theo lịch ca, ca phát sinh, thực nhận, chi tiết (${JSON.stringify(a?.hrm)})`);
  ok(b?.hrm && b.hrm.ps === true && b.hrm.ct?.suaBoi === 'Quản Lý Ba' && b.hrm.ct.lyDo === 'quên' && quenGio(b) === true && quenGio(a) === false, `T2. ca thiếu giờ ra: chi tiết người sửa, quenGio đúng (${JSON.stringify(b?.hrm?.ct)})`);
  const Bc = chay([w(7, N, 'LHP', 'Sáng')], file([hc('007', N, 'LHP', 'Ca Sáng')]), D0([nv(7)])), c = dongCua(Bc, N, 7);
  ok(c?.hrm && c.hrm.ct == null && c.hrm.tg === '06:45 - 12:30', 'T3. file kiểu cũ (không cột chi tiết): dòng không có ct, vẫn có lịch ca');
  const W0 = { in: '06:45', out: '12:30' }, q = (kieu, web, hrm) => quenGio({ kieu, web, hrm });
  ok(q('lam', W0, { vao: '06:44', ra: '' }) && q('lam', W0, { vao: '', ra: '12:30' }) && q('lam', W0, { khongCa: true, tu: 200000, vao: '', ra: '' }) && q('lam', W0, { vao: '', ra: '' })
    && q('hrm', null, { vao: '06:44', ra: '' }), 'T4. quên giờ: thiếu ra · thiếu vào · HRM tự phạt cả ca · có ca không giờ · ca chỉ HRM thiếu giờ ra');
  ok(!q('lam', W0, { vao: '06:44', ra: '12:30' }) && !q('lam', W0, null) && !q('lam', W0, { khongCa: true, tu: 0, cong: 50000, vao: '', ra: '' }) && !q('nghi', null, { khongCa: true, tu: 200000, vao: '', ra: '' })
    && !quenGio(null), 'T5. không phải quên giờ: đủ giờ · HRM không có ca · chỉ có phiếu · người nghỉ bị HRM tự phạt');
  // 16/12 tối (số thật): ca kế toán LHP chỉ chấm vào → lịch tháng ngày nào cũng "1 quên giờ". Dòng "không so" (chỉ xem / việc kế toán) không đếm.
  ok(!quenGio({ kieu: 'lam', web: W0, hrm: { vao: '06:51', ra: '' }, nhan: ['xem'] }) && !quenGio({ kieu: 'lam', web: W0, hrm: { vao: '06:51', ra: '' }, nhan: ['kdb'] }) && quenGio({ kieu: 'lam', web: W0, hrm: { vao: '06:51', ra: '' }, nhan: [] }),
    'T6. ca chỉ xem (chấm thẳng trên HRM) / việc kế toán: không đếm quên giờ; người thường vẫn đếm'); }

// ---- U. mọi khoản tiền HRM hiện đúng ca (anh Tiến 29/12/2026: "1 ngày nhưng 2 ca khác nhau sao lại gộp chung")
{ const cv = (id, ca, o = {}) => ({ id, report_id: 2000 + id, date: N, branch: 'LHP', shift: ca, absent_id: 8, absent: '8 – Web 8', helper_id: 7, helper: '7 – Web 7', reason: 'tu_tim', reason_label: 'Tự tìm người thay', x2: false, hours: 5, deduct_hours: 0, fine: 0, approved: true, ...o });
  const Wh = [w(7, N, 'LHP', 'Chiều', { r: 2001 }), w(7, N, 'LHP', 'Tối', { r: 2002 })], ca7 = [hc('007', N, 'LHP', 'Ca chiều'), hc('007', N, 'LHP', 'Ca tối')];
  const tong = (B, e, f) => B.ngay[N].rows.filter((r) => r.e === e).reduce((a, r) => a + (r.hrm?.[f] || 0), 0);
  // nghỉ hai ca (chiều + tối), HRM tự phạt 400.000đ cả ngày → mỗi ca 200.000đ
  { const B = chay(Wh, file(ca7, [hn('008', N, 'LHP', { ca: 2, phat: 400000 })]), D0([nv(7), nv(8)], [cv(1, 'Chiều'), cv(2, 'Tối')])), c = dongCua(B, N, 8, 'Chiều'), t = dongCua(B, N, 8, 'Tối');
    ok(c?.kieu === 'nghi' && t?.kieu === 'nghi' && c.hrm.tu === 200000 && t.hrm.tu === 200000 && c.hrm.phat === 200000 && t.hrm.phat === 200000 && c.hrm.tuCa && t.hrm.tuCa && tong(B, 8, 'phat') === 400000,
      'U1. nghỉ 2 ca, HRM tự phạt 400.000đ cả ngày → mỗi ca hiện 200.000đ, tổng ngày vẫn 400.000đ');
    ok(/^HRM tự phạt 200\.000đ \(Thiếu chấm công\) mà web không phạt/.test(c.lech[0]) && /^HRM tự phạt 200\.000đ/.test(t.lech[0]) && c.ghi.some((x) => /400\.000đ cả ngày.*2 ca × 200\.000đ/.test(x)), 'U2. mỗi ca báo đúng 200.000đ của ca đó, ghi chú nói rõ tổng cả ngày'); }
  // phạt không tròn ca (300.000đ / 2 ca) → để một dòng như cũ, ghi rõ không chia được
  { const B = chay(Wh, file(ca7, [hn('008', N, 'LHP', { ca: 2, phat: 300000 })]), D0([nv(7), nv(8)], [cv(1, 'Chiều'), cv(2, 'Tối')])), rs = B.ngay[N].rows.filter((r) => r.e === 8), co = rs.filter((r) => r.hrm?.tu > 0);
    ok(co.length === 1 && co[0].hrm.tu === 300000 && !co[0].hrm.tuCa && co[0].ghi.some((x) => /không chia được theo ca/.test(x)) && tong(B, 8, 'phat') === 300000, 'U3. phạt không tròn 200.000đ một ca → giữ một dòng, ghi "không chia được theo ca"'); }
  // một ca nghỉ, HRM phạt 200.000đ → như cũ (không cờ chia, không ghi chú thêm)
  { const B = chay([Wh[0]], file([ca7[0]], [hn('008', N, 'LHP', { ca: 1, phat: 200000 })]), D0([nv(7), nv(8)], [cv(1, 'Chiều')])), c = dongCua(B, N, 8, 'Chiều');
    ok(c.hrm.tu === 200000 && !c.hrm.tuCa && !c.ghi.some((x) => /cả ngày/.test(x)), 'U4. chỉ một ca: giữ nguyên như trước'); }
  // bỏ ca chiều (web phạt 200.000đ) + nghỉ tự tìm ca tối, HRM phạt 400.000đ → ca chiều khớp phạt (không báo "Phạt lệch 400.000đ"), ca tối báo HRM tự phạt 200.000đ
  { const B = chay(Wh, file(ca7, [hn('008', N, 'LHP', { ca: 2, phat: 400000 })]), D0([nv(7), nv(8)], [cv(1, 'Chiều', { reason: 'bo_ca', reason_label: 'Bỏ ca', helper_id: null, helper: null, hours: 0, fine: 200000 }), cv(2, 'Tối')])),
      c = dongCua(B, N, 8, 'Chiều'), t = dongCua(B, N, 8, 'Tối');
    ok(c.hrm.tu === 200000 && c.web.phat === 200000 && !c.lech.some((x) => /Phạt lệch|HRM tự phạt/.test(x)) && t.hrm.tu === 200000 && /^HRM tự phạt 200\.000đ/.test(t.lech[0]), 'U5. bỏ ca + nghỉ tự tìm cùng ngày: ca bỏ khớp phạt 200.000đ, ca nghỉ kia báo HRM tự phạt 200.000đ'); }
  // phiếu cộng x2 của ca Tối trên HRM: dời về dòng ca Tối của người làm hộ (trước nằm ở dòng ca Chiều — dòng đầu của ngày)
  { const cov = [cv(2, 'Tối', { reason: 'nho_ql', reason_label: 'Nhờ quản lý tìm', x2: true, hours: 5.75, deduct_hours: 5.75 })];
    const B = chay(Wh, file(ca7, [], [hp('007', N, 'LHP', false, 115000), hp('007', N, 'LHP', false, 33000, 'Thưởng')]), D0([nv(7), nv(8)], cov)), c = dongCua(B, N, 7, 'Chiều'), t = dongCua(B, N, 7, 'Tối');
    ok(t.hrm.phieuDs?.length === 1 && t.hrm.phieuDs[0].tien === 115000 && /khớp cộng x2/.test(t.hrm.phieuDs[0].khop) && t.hrm.cong === 115000 && t.hrm.phieu.length === 1, 'U6. phiếu cộng HRM khớp x2 của ca Tối → hiện ở dòng ca Tối');
    ok(c.hrm.phieuDs.length === 1 && c.hrm.phieuDs[0].tien === 33000 && c.hrm.phieuDs[0].i === 1 && !c.hrm.phieuDs[0].khop && c.hrm.cong === 33000 && tong(B, 7, 'cong') === 148000, 'U7. phiếu HRM không khớp khoản nào ở lại dòng đầu, giữ số thứ tự gốc; tổng cộng của ngày không đổi'); }
}

// ---- V. HRM để "Toàn thời gian" mà mức như lương giờ (anh Tiến 29/12/2026: "Chỉ báo đỏ, không so tiền")
{ const B = chay([w(52, N, 'HS', 'Chiều', { in: '12:30', out: '17:30', gio: 5 })], file([hc('052', N, 'HS', 'Ca chiều', { ft: true, mucFt: 22000, vao: '12:30', ra: '17:30', gio: 5, luong: 474 })]), D0([nv(52)]));
  const r = dongCua(B, N, 52);
  ok(r.tt !== 'khop' && r.nhan.includes('ft') && r.lech.length === 1 && /^HRM để loại "Toàn thời gian" \(lương tháng\) nhưng mức 22\.000đ/.test(r.lech[0]) && /474đ/.test(r.lech[0]) && !r.gio, 'V1. lương tháng mức 22.000đ: báo đỏ, không so giờ / tiền');
  const B2 = chay([w(11, N, 'HS', 'Chiều', { in: '12:30', out: '17:30', gio: 5 })], file([hc('011', N, 'HS', 'Ca chiều', { ft: true, vao: '12:30', ra: '17:30', gio: 5, luong: 156250 })]), D0([nv(11)]));
  const r2 = dongCua(B2, N, 11);
  ok(r2.tt === 'khop' && r2.lech.length === 0 && r2.ghi.some((g) => /^Lương tháng — so giờ, không so tiền/.test(g)), 'V2. lương tháng 7 triệu, giờ khớp: khớp'); }
// lỗi 5 (anh Tiến 29/12/2026): lương tháng — so giờ (tối đa 8 giờ một ngày) và tiền theo công thức HRM
{ const B = chay([w(11, N, 'LHP', 'Chiều', { ft: true, in: '15:00', out: '17:30', gio: 2.5 }), w(11, N, 'LHP', 'Tối', { ft: true, in: '17:30', out: '23:00', gio: 5.5, r: 3 })],
    file([hc('011', N, 'LHP', 'Full time ca tối', { ft: true, vao: '15:00', ra: '20:17', gio: 5.28, luong: 165000 })]), D0([nv(11)]));
  const b = dongCua(B, N, 11, 'Tối');
  ok(b.tt !== 'khop' && b.gio && /^Giờ tính lương lệch 2,72 giờ: web 8 \(2 ca\) · HRM 5,28/.test(b.lech[0]) && /— lương tháng, HRM trả theo giờ HRM$/.test(b.lech[0]), 'V4. lương tháng: HRM ra sớm 2,72 giờ → báo lệch giờ (không ghi số tiền)'); }
{ const B = chay([w(11, N, 'LHP', 'Tối', { ft: true, in: '15:00', out: '23:00', gio: 8 })], file([hc('011', N, 'LHP', 'Full time ca tối', { ft: true, vao: '15:00', ra: '23:00', gio: 8, luong: 200000 })]), D0([nv(11)]));
  const r = dongCua(B, N, 11, 'Tối');
  ok(r.tt === 'khop' && !r.gio && r.lech.length === 0, 'V5. lương tháng: giờ khớp thì khớp, không so tiền (HRM 200.000đ vẫn khớp)'); }
{ const B = chay([w(18, N, 'LHP', 'Sáng', { ft: true, in: '06:45', out: '12:30', gio: 5.75 }), w(18, N, 'LHP', 'Chiều', { ft: true, in: '12:30', out: '15:00', gio: 2.5, r: 4 })],
    file([hc('018', N, 'LHP', 'Full time ca sáng', { tg: '06:45 - 15:00', muc: 25000, vao: '07:28', ra: '15:00', gio: 7.53 })]), D0([nv(18)]));
  const a = dongCua(B, N, 18, 'Sáng'), b = dongCua(B, N, 18, 'Chiều');
  ok(a.tt !== 'khop' && a.nhan.includes('ft') && a.lech.length === 1 && /^HRM để loại "Bán thời gian" \(lương giờ 25\.000đ\) nhưng web xếp ca FULL TIME/.test(a.lech[0]) && !a.gio && b.hrmVi === 'chung' && b.tt === 'khop', 'V3. web xếp ca FULL TIME mà HRM để lương giờ: báo đỏ một lần, không so giờ / tiền'); }

console.log(hong.length ? `HỎNG ${hong.length}/${n}:\n- ${hong.join('\n- ')}` : `ĐẠT ${n}/${n} ý`);
process.exit(hong.length ? 1 : 0);
