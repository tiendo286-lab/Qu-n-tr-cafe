// Bài thử hàm thuần docs/js/bang_cong_hrm_ca_tinh.js ("So ca với HRM", tệp 297). Chạy: node kiem_tra/bang_cong_hrm_ca_tinh.mjs
import { docLuongHrm } from '../docs/js/bang_cong_hrm_tinh.js';
import { docChamCongHrm, soCaHrm } from '../docs/js/bang_cong_hrm_ca_tinh.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const DAU = ['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Lương cơ bản', 'Loại hợp đồng', 'Mức lương tính công', 'Chi nhánh', 'Bộ phận', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc', 'Giờ check-in thực tế', 'Giờ check-out thực tế', 'Số giờ làm việc', 'Số giờ làm việc quy đổi'];
const CS = { LHP: 'Milano coffee LHP', 'ĐK': 'Milano Coffee Đông Khê', HS: 'Milano Coffee Hồ Sen', LL: 'LeLa Cafe', LLB: 'LELA WORKING BOX' };
const KHUNG = { 'Ca Sáng': '06:45 - 12:30', 'Ca chiều': '12:30 - 17:30', 'Ca tối': '17:30 - 23:00', 'Full time ca tối': '15:00 - 23:00', 'Full time ca sáng': '06:45 - 15:00', 'Ca sáng ': '07:45 - 13:00' };
// một dòng "Lương theo ca" của HRM
const h = (ma, ngay, cs, ca, o = {}) => { const [y, m, d] = ngay.split('-'); const ps = ca === 'Ca phát sinh';
  return [`${d}/${m}/${y}`, 'T2', 'Hrm ' + ma, ma, 'Bán thời gian', 20000, 'Chính thức', 20000, CS[cs] || cs, 'Bộ phận Phục vụ', ca, ps ? 'Ca phát sinh' : 'Ca thường', o.tg || KHUNG[ca] || '', o.vao ?? '06:50', 'ra' in o ? o.ra : '12:31', '05:41:00', o.gio ?? 5.68]; };
// một ca thực tế trên web (app_bc_hrm_ca)
const w = (e, code, d, cs, ca, o = {}) => ({ e, code, name: 'Web ' + code, d, cs, ca, in: o.in ?? '06:45', out: o.out ?? '12:30', r: 1000 + e, tm: !!o.tm });
const L = (dong, them = {}) => docLuongHrm({ 'Lương theo ca': [DAU, ...dong], ...them });
const NG = [1, 2, 3, 4, 5, 6, 7, 8].map((e) => ({ employee_id: e, code: e === 2 ? '2' : 'NV0' + e, name: 'Web NV0' + e }));
const so = (W, H, xong = [], them = {}) => soCaHrm(W, L(H, them), { thang: '2026-11', nguoi: NG, xong });
const it = (R) => R.lech.flatMap((p) => p.items), kieu = (R) => it(R).map((i) => i.kieu).join();

// 1–2. khớp
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng')], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng')]);
  ok(R.dem.khop === 1 && it(R).length === 0 && R.conLech === 0, `1. cùng người, ngày, chi nhánh, ca: khớp, không có dòng lệch (${JSON.stringify(R.dem)})`); }
{ const R = so([w(2, '2', '2026-11-03', 'ĐK', 'Tối', { in: '17:30', out: '23:00' })], [h('002', '2026-11-03', 'ĐK', 'Ca tối', { vao: '17:20', ra: '23:05' })]);
  ok(R.dem.khop === 1 && it(R).length === 0, '2. mã HRM "002" khớp mã web "2"'); }
// 3. giờ lệch nhiều: vẫn là có ca (không khoá), nhưng hiện là một chỗ lệch giờ (anh Tiến đổi 09/12: "Báo khi lệch từ 30 phút")
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng')], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng', { vao: '09:30', ra: '10:00', gio: 0.5 })]);
  ok(R.dem.khop === 1 && kieu(R) === 'gio_it' && R.conLech === 0 && R.conGio === 1 && it(R)[0].khoa === false, `3. giờ hai bên lệch nhiều: vẫn tính là có ca, không khoá, hiện một chỗ lệch giờ (${kieu(R)} · ${R.conLech} · ${R.conGio})`); }
// 4. HRM thiếu giờ ra
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng')], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng', { ra: null, gio: 0 })]), i = it(R)[0];
  ok(kieu(R) === 'thieu_ra' && /Bổ sung giờ ra/.test(i.text) && /LHP/.test(i.text) && /06:50/.test(i.sub) && /12:30/.test(i.sub) && R.dem.thieu_ra === 1 && R.dem.khop === 0, `4. HRM có giờ vào, chưa có giờ ra: báo bổ sung giờ ra, kèm giờ web ghi (${i?.text} / ${i?.sub})`); }
// 5. web có, HRM không
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng'), w(1, 'NV01', '2026-11-04', 'HS', 'Chiều', { in: '12:30', out: '17:30' })], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng')]), i = it(R)[0];
  ok(kieu(R) === 'thieu_hrm' && i.d === '2026-11-04' && i.cs === 'HS' && i.ca === 'Chiều' && /Thêm công/.test(i.text) && /HS/.test(i.text) && /12:30–17:30/.test(i.text), `5. web có đi làm, HRM không có ca: báo thêm công, đủ chi nhánh + ca + giờ (${i?.text})`); }
// 6. khác chi nhánh: một dòng, không tách thành "thiếu" + "thừa"
{ const R = so([w(1, 'NV01', '2026-11-03', 'ĐK', 'Sáng')], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng')]), i = it(R)[0];
  ok(kieu(R) === 'khac_cs' && /ĐK/.test(i.text) && /LHP/.test(i.text) && i.cs === 'ĐK', `6. cùng ngày + ca, khác chi nhánh: một dòng "sửa chi nhánh" (${i?.text})`); }
// 7. khác ca
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Chiều', { in: '12:30', out: '17:30' })], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng')]), i = it(R)[0];
  ok(kieu(R) === 'khac_ca' && /Chiều/.test(i.text) && /Ca Sáng/.test(i.text), `7. cùng ngày + chi nhánh, khác ca: một dòng "sửa ca" (${i?.text})`); }
// 8. HRM có, web không
{ const R = so([], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng')]), i = it(R)[0];
  ok(kieu(R) === 'thua_hrm' && /Kiểm tra/.test(i.text) && /LHP/.test(i.text) && /web không ghi/.test(i.text) && R.lech[0].code === 'NV01' && R.lech[0].e === 1, `8. HRM có công, web không ghi đi làm: báo kiểm tra (${i?.text})`); }
// 9. ca phát sinh rất ngắn (bấm vào sớm trước ca) không đem so
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng')], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng'), h('NV01', '2026-11-03', 'LHP', 'Ca phát sinh', { tg: '06:24 - 06:45', vao: '06:24', ra: '06:45', gio: 0.3 })]);
  ok(it(R).length === 0 && R.rieng.psNgan === 1 && R.dem.khop === 1, '9. ca phát sinh dưới 1 giờ (bấm vào sớm): bỏ qua, không báo lệch'); }
// 10. FULL TIME trên HRM là một dòng, trên web là hai phiếu ca
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Chiều', { in: '15:00', out: '17:30' }), w(1, 'NV01', '2026-11-03', 'LHP', 'Tối', { in: '17:30', out: '23:00' })], [h('NV01', '2026-11-03', 'LHP', 'Full time ca tối', { vao: '15:00', ra: '23:00', gio: 8 })]);
  ok(it(R).length === 0 && R.dem.khop === 2, `10. HRM "Full time ca tối" 15:00–23:00 khớp cả ca Chiều lẫn ca Tối trên web (${kieu(R)})`); }
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng'), w(1, 'NV01', '2026-11-03', 'LHP', 'Chiều', { in: '12:30', out: '15:00' })], [h('NV01', '2026-11-03', 'LHP', 'Full time ca sáng', { vao: '06:45', ra: '15:00', gio: 8.25 })]);
  ok(it(R).length === 0 && R.dem.khop === 2, '10b. HRM "Full time ca sáng" 06:45–15:00 khớp ca Sáng + ca Chiều'); }
// 11. ca phát sinh dài: xếp ca theo khung giờ
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Chiều', { in: '13:00', out: '17:00' })], [h('NV01', '2026-11-03', 'LHP', 'Ca phát sinh', { tg: '13:00 - 17:00', vao: '13:00', ra: '17:00', gio: 4 })]);
  ok(it(R).length === 0 && R.dem.khop === 1, '11. ca phát sinh 13:00–17:00 trên HRM khớp ca Chiều trên web'); }
// 12. ca diện trả tiền mặt
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng', { tm: true })], [], [], { 'Lương tổng hợp theo chu kỳ': [['Kỳ lương', 'STT', 'Mã nhân viên', 'Nhân viên', 'Lương cơ bản'], ['11', 1, 'NV01', 'Hrm NV01', 20000]] });
  ok(it(R).length === 0 && R.rieng.tm === 1, `12. ca trả tiền mặt, HRM không có công: đúng, để riêng (${kieu(R)} · ${JSON.stringify(R.rieng)})`); }
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng', { tm: true })], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng')]), i = it(R)[0];
  ok(kieu(R) === 'tm_trung' && /tiền mặt/.test(i.text) && /HRM cũng có công/.test(i.text), `12b. ca trả tiền mặt mà HRM cũng có công: báo kiểm tra kẻo trả hai lần (${i?.text})`); }
// 13. người không có trong file HRM
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng'), w(7, 'NV07', '2026-11-03', 'LHP', 'Sáng'), w(7, 'NV07', '2026-11-04', 'LHP', 'Sáng')], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng')]);
  ok(it(R).length === 0 && R.rieng.ngoaiHrm.length === 1 && R.rieng.ngoaiHrm[0].code === 'NV07' && R.rieng.ngoaiHrm[0].so === 2, `13. người có ca trên web nhưng không có trong file HRM: để riêng theo người, không tính là lệch (${JSON.stringify(R.rieng.ngoaiHrm)})`); }
// 14. người chỉ có trên HRM (web không có mã này)
{ const R = so([], [h('999', '2026-11-03', 'LHP', 'Ca Sáng'), h('999', '2026-11-04', 'LHP', 'Ca Sáng')]);
  ok(it(R).length === 0 && R.rieng.ngoaiWeb.length === 1 && R.rieng.ngoaiWeb[0].ma === '999' && R.rieng.ngoaiWeb[0].so === 2, '14. mã chỉ có trên HRM, web không có người này: để riêng'); }
// 15. ca ở Box trên HRM (web không chấm Box)
{ const R = so([], [h('NV01', '2026-11-03', 'LLB', 'Ca sáng ')]);
  ok(it(R).length === 0 && R.rieng.box === 1, '15. ca ở Box trên HRM: để riêng, không báo lệch'); }
{ const R = so([w(1, 'NV01', '2026-11-03', 'LL', 'Sáng')], [h('NV01', '2026-11-03', 'LLB', 'Ca sáng ')]);
  ok(kieu(R) === 'khac_cs' && R.rieng.box === 0, '15b. web ghi làm ở LL mà HRM ghi ca ở Box: báo khác chi nhánh'); }
// 16. dấu "Đã xem, để nguyên" và khoá
{ const TONG = { 'Lương tổng hợp theo chu kỳ': [['Kỳ lương', 'STT', 'Mã nhân viên', 'Nhân viên', 'Lương cơ bản'], ['11', 1, 'NV01', 'Hrm NV01', 20000]] };   // NV01 có trên HRM nhưng tháng này HRM chưa có ca nào
  const W = [w(1, 'NV01', '2026-11-04', 'HS', 'Chiều'), w(3, 'NV03', '2026-11-05', 'LL', 'Tối')], R0 = so(W, [h('NV03', '2026-11-09', 'LHP', 'Ca Sáng')], [], TONG), ks = it(R0).map((i) => i.k);
  ok(ks.length === 3 && new Set(ks).size === 3 && ks.every((k) => /^[a-z0-9]{1,6}(:[0-9]{1,12}){1,4}$/.test(k)), `16. mỗi dòng lệch một khoá riêng, đúng dạng máy chủ nhận (${ks})`);
  const R1 = so(W, [h('NV03', '2026-11-09', 'LHP', 'Ca Sáng')], [ks[0]], TONG);
  ok(R0.conLech === 3 && R1.conLech === 2 && it(R1).find((i) => i.k === ks[0]).xong && it(R1).filter((i) => i.xong).length === 1 && R1.tong === 3, `16b. tích "Đã xem, để nguyên": còn lệch giảm, dòng vẫn hiện (${R0.conLech} → ${R1.conLech})`); }
{ const R = so([], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng'), h('NV01', '2026-11-03', 'LHP', 'Ca Sáng')]), ks = it(R).map((i) => i.k);
  ok(ks.length === 2 && ks[0] !== ks[1], `16c. hai dòng HRM giống hệt nhau: hai khoá khác nhau (${ks})`); }
// 17. xếp theo mã, trong người xếp theo ngày
{ const R = so([w(3, 'NV03', '2026-11-05', 'LL', 'Tối'), w(1, 'NV01', '2026-11-09', 'HS', 'Chiều'), w(1, 'NV01', '2026-11-04', 'HS', 'Chiều')], [h('NV01', '2026-11-20', 'LHP', 'Ca Sáng'), h('NV03', '2026-11-20', 'LHP', 'Ca Sáng')]);
  ok(R.lech.map((p) => p.code).join() === 'NV01,NV03' && R.lech[0].items.map((i) => i.d).join() === '2026-11-04,2026-11-09,2026-11-20' && R.lech[0].name === 'Web NV01', '17. xếp theo mã nhân viên, trong mỗi người xếp theo ngày; tên lấy của web'); }
// 18. chỉ so trong tháng đang xem
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng')], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng'), h('NV01', '2026-10-31', 'LHP', 'Ca Sáng'), h('NV01', '2026-12-01', 'LHP', 'Ca Sáng')]);
  ok(it(R).length === 0 && R.dem.khop === 1, '18. dòng HRM ngoài tháng đang xem: không đem so'); }
// 19. đếm
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng'), w(1, 'NV01', '2026-11-04', 'LHP', 'Sáng'), w(3, 'NV03', '2026-11-04', 'ĐK', 'Sáng'), w(4, 'NV04', '2026-11-04', 'HS', 'Sáng')],
    [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng'), h('NV01', '2026-11-04', 'LHP', 'Ca Sáng', { ra: '' }), h('NV03', '2026-11-04', 'LHP', 'Ca Sáng'), h('NV03', '2026-11-08', 'LHP', 'Ca tối'), h('NV04', '2026-11-20', 'HS', 'Ca Sáng')]);
  ok(R.dem.khop === 1 && R.dem.thieu_ra === 1 && R.dem.khac_cs === 1 && R.dem.thua_hrm === 2 && R.dem.thieu_hrm === 1 && R.tong === 5 && R.conLech === 5 && R.caWeb === 4 && R.caHrm === 5, `19. đếm từng kiểu (${JSON.stringify(R.dem)} · tổng ${R.tong})`); }
// 20. file HRM thiếu cột để so ca
{ let loi = ''; try { soCaHrm([], docLuongHrm({ 'Lương theo ca': [['Ngày', 'Nhân viên', 'Mã nhân viên', 'Mức lương tính công'], ['03/11/2026', 'Hrm', 'NV01', 20000]] }), { thang: '2026-11', nguoi: NG }); } catch (e) { loi = e.message; }
  ok(/Chi nhánh|Ca làm việc/.test(loi), `20. file lương thiếu cột Chi nhánh / Ca làm việc: báo rõ, không so bừa (${loi})`); }
// 21. giờ ra ghi "-" cũng là thiếu
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng')], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng', { ra: '-', gio: 0 })]);
  ok(kieu(R) === 'thieu_ra', '21. giờ ra ghi "-": tính là thiếu giờ ra'); }
// 22. hai ca cùng ngày ở hai chi nhánh, HRM đủ cả hai
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng'), w(1, 'NV01', '2026-11-03', 'ĐK', 'Tối', { in: '17:30', out: '23:00' })], [h('NV01', '2026-11-03', 'ĐK', 'Ca tối', { vao: '17:28', ra: '23:03' }), h('NV01', '2026-11-03', 'LHP', 'Ca Sáng')]);
  ok(it(R).length === 0 && R.dem.khop === 2, '22. hai ca cùng ngày ở hai chi nhánh, HRM có đủ: khớp cả hai'); }
// 23. khớp đúng trước, rồi mới xét khác chi nhánh (không ghép chéo)
{ const R = so([w(1, 'NV01', '2026-11-03', 'ĐK', 'Sáng'), w(1, 'NV01', '2026-11-03', 'LHP', 'Tối', { in: '17:30', out: '23:00' })], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng'), h('NV01', '2026-11-03', 'LHP', 'Ca tối', { vao: '17:28', ra: '23:03' })]);
  ok(kieu(R) === 'khac_cs' && R.dem.khop === 1 && it(R)[0].ca === 'Sáng', `23. một ca khớp, một ca khác chi nhánh: chỉ báo đúng ca lệch (${kieu(R)})`); }

// ---------- Bảng chấm công của HRM (không bắt buộc — anh Tiến chọn 09/12 "Có, đọc thêm"): chỉ rõ ca HRM đã xếp nhưng quên chấm công
const DAU_CC = ['Ngày', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Chi nhánh', 'Bộ phận', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc', 'Trạng thái', 'Giờ check-in', 'Giờ check-out', 'Số giờ làm việc'];
// một dòng trang "Danh sách theo lịch làm việc"; quen = true → "Quên chấm công" (không có giờ vào / ra)
const c = (ma, ngay, cs, ca, quen, o = {}) => { const [y, m, d] = ngay.split('-');
  return [`${d}/${m}/${y}`, 'Hrm ' + ma, ma, 'Bán thời gian', CS[cs] || cs, 'Bộ phận Phục vụ', ca, ca === 'Ca phát sinh' ? 'Ca phát sinh' : 'Ca thường', (o.tg || KHUNG[ca] || '').replace(/ /g, ''), quen ? 'Quên chấm công' : 'Đã chấm công', quen ? '-' : (o.vao ?? '06:50'), quen ? '-' : (o.ra ?? '12:31'), quen ? '-' : '05:41:00']; };
const CC = (dong) => docChamCongHrm({ 'Bảng Chấm Công': [['STT', 'Mã nhân viên']], 'Danh sách theo lịch làm việc': [DAU_CC, ...dong] });
const TONG = { 'Lương tổng hợp theo chu kỳ': [['Kỳ lương', 'STT', 'Mã nhân viên', 'Nhân viên', 'Lương cơ bản'], ['x', 1, 'NV01', 'Hrm NV01', 20000]] };   // NV01 có trên HRM dù không có ca nào
const soCc = (W, H, dongCc, xong = []) => soCaHrm(W, L(H, TONG), { thang: '2026-11', nguoi: NG, xong, cc: dongCc ? CC(dongCc).ca : null });
{ const R = CC([c('002', '2026-11-03', 'LHP', 'Ca Sáng', true), c('NV01', '2026-11-04', 'ĐK', 'Ca tối', false, { vao: '17:25', ra: '23:02' })]), a = R.ca[0], b = R.ca[1];
  ok(R.ca.length === 2 && a.ma === '2' && a.d === '2026-11-03' && a.cs === CS.LHP && a.tenCa === 'Ca Sáng' && a.quen === true && a.vao === '' && a.ra === '' && b.quen === false && b.vao === '17:25' && b.ra === '23:02' && R.thang.join() === '2026-11',
    `24. đọc trang "Danh sách theo lịch làm việc": mã gọn, ngày, chi nhánh, ca, quên chấm công, giờ vào / ra (${JSON.stringify(R.ca)})`); }
{ let loi = ''; try { docChamCongHrm({ 'Lương theo ca': [DAU] }); } catch (e) { loi = e.message; }
  ok(/Bảng chấm công/.test(loi), `25. chọn nhầm file không phải Bảng chấm công: báo rõ (${loi})`); }
{ const W1 = [w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng')], R0 = soCc(W1, [], null), R = soCc(W1, [], [c('NV01', '2026-11-03', 'LHP', 'Ca Sáng', true)]), i = it(R)[0];
  ok(kieu(R) === 'quen_cc' && /Bổ sung chấm công trên HRM: LHP · ca Sáng/.test(i.text) && /đã xếp ca này/.test(i.sub) && R.dem.quen_cc === 1 && R.dem.thieu_hrm === 0 && R.conLech === 1 && R.rieng.quenNghi === 0,
    `26. web có đi làm, HRM đã xếp ca nhưng quên chấm công: báo "bổ sung chấm công", vẫn tính là lệch (${i?.text} · ${i?.sub})`);
  ok(kieu(R0) === 'thieu_hrm' && /Thêm công trên HRM/.test(it(R0)[0].text) && R0.rieng.quenNghi === 0 && R0.coCc === false && R.coCc === true, '31. không chọn Bảng chấm công: báo như cũ "Thêm công trên HRM"');
  ok(it(R0)[0].k === i.k && it(soCc(W1, [], [c('NV01', '2026-11-03', 'LHP', 'Ca Sáng', true)], [i.k]))[0].xong === true, `33. chọn thêm Bảng chấm công không làm mất dấu "để nguyên" đã tích (${it(R0)[0].k} · ${i.k})`); }
{ const R = soCc([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng')], [], [c('NV01', '2026-11-09', 'LHP', 'Ca Sáng', false)]), i = it(R)[0];
  ok(kieu(R) === 'thieu_hrm' && /Thêm ca và chấm công trên HRM: LHP · ca Sáng/.test(i.text) && /chưa xếp ca này/.test(i.sub) && R.dem.thieu_hrm === 1, `27. web có đi làm, Bảng chấm công cũng không có ca: báo "thêm ca và chấm công" (${i?.text} · ${i?.sub})`); }
{ const R = soCc([w(1, 'NV01', '2026-11-03', 'LHP', 'Chiều', { in: '12:30', out: '17:30' })], [], [c('NV01', '2026-11-03', 'LHP', 'Ca chiều', false, { vao: '12:30', ra: '17:30' })]), i = it(R)[0];
  ok(kieu(R) === 'thieu_hrm' && /Xuất lại Báo cáo lương/.test(i.text) && /12:30/.test(i.sub) && /17:30/.test(i.sub) && R.conLech === 1, `28. Bảng chấm công đã có công mà Báo cáo lương chưa có: báo xuất lại Báo cáo lương (${i?.text} · ${i?.sub})`); }
{ const R = soCc([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng')], [], [c('NV01', '2026-11-03', 'ĐK', 'Ca Sáng', true)]), i = it(R)[0];
  ok(kieu(R) === 'thieu_hrm' && /Thêm ca và chấm công trên HRM: LHP · ca Sáng/.test(i.text) && /hôm đó HRM xếp ĐK · Ca Sáng/.test(i.sub) && R.rieng.quenNghi === 0, `29. HRM xếp ca ở chi nhánh khác rồi quên chấm công: nhắc có thể xếp nhầm chi nhánh / ca (${i?.sub})`); }
{ const R = soCc([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng')], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng')], [c('NV01', '2026-11-03', 'LHP', 'Ca Sáng', false), c('NV01', '2026-11-05', 'ĐK', 'Ca tối', true), c('NV01', '2026-10-31', 'ĐK', 'Ca tối', true)]);
  const i = it(R)[0];
  ok(it(R).length === 1 && i.kieu === 'quen_phat' && i.d === '2026-11-05' && i.cs === 'ĐK' && i.ca === 'Tối' && i.khoa === false && i.phat === null && i.phu.join() === 'Tối' && i.hrm.quen === true && !i.web && /HRM đang phạt quên chấm công: ĐK · Ca tối/.test(i.text)
    && R.dem.khop === 1 && R.dem.quen_phat === 1 && R.rieng.quenNghi === 0 && R.conLech === 0 && R.conGio === 0,
    `30. HRM xếp ca, không ai chấm công, web không ghi đi làm (anh Tiến 09/12: HRM tự phạt những ca này → phải hiện): thành một dòng "HRM đang phạt", không khoá file phiếu, không đếm là lệch giờ; tháng khác không hiện (${kieu(R)} · ${i?.text})`); }
{ const R = soCc([], [], [c('ZZ9', '2026-11-05', 'ĐK', 'Ca tối', true)]);
  const x = R.rieng.quenPhat?.[0];
  ok(it(R).length === 0 && R.rieng.quenNghi === 0 && R.rieng.quenPhat?.length === 1 && x.ma === 'ZZ9' && x.d === '2026-11-05' && x.cs === 'ĐK' && x.tenCa === 'Ca tối' && x.phat === null,
    `54. ca quên chấm công của mã chỉ có trên HRM: web không có người này nên không vào khung nào, nhưng vẫn kê từng ca ở ngoài danh sách (${JSON.stringify(R.rieng.quenPhat)})`); }
{ const R = soCc([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng')], [], [c('NV01', '2026-11-03', 'ĐK', 'Ca Sáng', true)]), i = it(R)[0];
  ok(it(R).length === 1 && i.kieu === 'thieu_hrm' && /HRM đang phạt ca quên chấm công đó/.test(i.ghi) && i.phat === null, `57. HRM xếp nhầm chi nhánh rồi quên chấm công: dòng "thêm ca" nhắc luôn HRM đang phạt ca xếp nhầm (${i?.ghi})`); }
// mức phạt lấy từ trang "Lương theo ngày" (Tổng số tiền phạt của ngày · chi nhánh) trừ đi các khoản phạt đã ghi theo ca (đi muộn…)
{ const NGAY = [['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Chi nhánh', 'Tổng số tiền phạt'], ['05/11/2026', 'T5', 'x', 'NV01', CS['ĐK'], '200000'], ['03/11/2026', 'T3', 'x', 'NV01', CS.LHP, 251000], ['04/11/2026', 'T4', 'x', 'NV01', CS.LHP, 51000], ['06/11/2026', 'T6', 'x', 'NV01', CS.HS, 0]];
  const DAU2 = [...DAU, 'Phạt Đi muộn', 'Phạt Về sớm'], hp = (...a) => [...h(...a), 51000, 0];
  const Lp = docLuongHrm({ 'Lương theo ca': [DAU2, hp('NV01', '2026-11-03', 'LHP', 'Ca tối'), hp('NV01', '2026-11-04', 'LHP', 'Ca Sáng')], 'Lương theo ngày': NGAY, ...TONG });
  ok(Lp.phatQuen && Lp.phatQuen[`NV01|2026-11-05|${CS['ĐK'].toLowerCase()}`] === 200000 && Lp.phatQuen[`NV01|2026-11-03|${CS.LHP.toLowerCase()}`] === 200000 && !(`NV01|2026-11-04|${CS.LHP.toLowerCase()}` in Lp.phatQuen) && L([], TONG).phatQuen === null,
    `55. đọc mức HRM tự phạt: tổng phạt của ngày trừ phạt đi muộn / về sớm theo ca; file không có trang "Lương theo ngày" thì không biết mức (${JSON.stringify(Lp.phatQuen)})`);
  const cc = CC([c('NV01', '2026-11-05', 'ĐK', 'Ca tối', true), c('NV01', '2026-11-03', 'LHP', 'Ca Sáng', true), c('NV01', '2026-11-06', 'HS', 'Ca Sáng', true)]).ca;
  const R = soCaHrm([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng'), w(1, 'NV01', '2026-11-03', 'LHP', 'Tối', { in: '17:30', out: '23:00' })], Lp, { thang: '2026-11', nguoi: NG, cc }), a = it(R).find((i) => i.kieu === 'quen_phat'), b = it(R).find((i) => i.kieu === 'quen_cc');
  ok(a && a.phat === 200000 && /200\.000đ/.test(a.text) && b && b.phat === 200000 && /phạt quên chấm công 200\.000đ/.test(b.ghi) && R.dem.quen_phat === 1 && R.rieng.quenNghi === 1,
    `56. dòng "HRM đang phạt" và dòng "Quên chấm công" ghi rõ mức phạt; ca quên chấm công mà HRM không phạt thì không hiện (${a?.text} · ${b?.ghi} · ${R.rieng.quenNghi})`); }
{ const R = soCc([w(1, 'NV01', '2026-11-03', 'LHP', 'Chiều', { in: '15:00', out: '17:30' }), w(1, 'NV01', '2026-11-03', 'LHP', 'Tối', { in: '17:30', out: '23:00' })], [], [c('NV01', '2026-11-03', 'LHP', 'Full time ca tối', true)]);
  ok(kieu(R) === 'quen_cc,quen_cc' && R.dem.quen_cc === 2 && R.rieng.quenNghi === 0, `32. "Full time ca tối" quên chấm công ứng với cả ca Chiều và ca Tối của web (${kieu(R)})`); }
{ const R = soCc([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng')], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng')], [c('NV01', '2026-11-03', 'LHP', 'Ca Sáng', false), c('NV01', '2026-11-03', 'LHP', 'Ca Sáng', true)]);
  ok(it(R).length === 0 && R.rieng.quenNghi === 0, `34. ca đã khớp mà Bảng chấm công còn một dòng "quên" trùng ca đó: không đếm là nghỉ (${R.rieng.quenNghi})`); }
{ const R = soCc([w(1, 'NV01', '2026-11-03', 'LHP', 'Chiều', { in: '15:00', out: '17:30' })], [], [c('NV01', '2026-11-03', 'LHP', 'Ca phát sinh', false, { tg: '17:00-17:30', vao: '17:00', ra: '17:30' })]), i = it(R)[0];
  ok(kieu(R) === 'thieu_hrm' && /Thêm ca và chấm công/.test(i.text) && !/Xuất lại/.test(i.text), `35. ca phát sinh không quá 1 tiếng trong Bảng chấm công không tính là đã có công (${i?.text})`); }
// ---------- quên bấm giờ ra = HRM tính 0 giờ, mất lương (anh Tiến 09/12): ca nào thiếu giờ ra cũng phải hiện, kể cả của người / ca web không chấm
{ const R = so([], [h('ZZ9', '2026-11-03', 'LHP', 'Ca Sáng', { ra: null, gio: 0 }), h('ZZ9', '2026-11-04', 'LHP', 'Ca Sáng')]), x = R.rieng.thieuRa;
  ok(it(R).length === 0 && x.length === 1 && x[0].ma === 'ZZ9' && x[0].d === '2026-11-03' && x[0].cs === 'LHP' && x[0].tenCa === 'Ca Sáng' && x[0].vao === '06:50' && R.rieng.ngoaiWeb[0].so === 2,
    `36. mã chỉ có trên HRM mà thiếu giờ ra: ghi rõ từng ca ở danh sách riêng (${JSON.stringify(x)})`); }
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng')], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng'), h('NV01', '2026-11-03', 'LLB', 'Ca tối', { ra: null, gio: 0 }), h('NV01', '2026-11-04', 'LLB', 'Ca tối')]), x = R.rieng.thieuRa;
  ok(R.rieng.box === 2 && x.length === 1 && x[0].cs === 'LLB' && x[0].d === '2026-11-03' && it(R).length === 0, `37. ca ở Box thiếu giờ ra: cũng ghi rõ (${JSON.stringify(x)})`); }
{ const R = so([w(1, 'NV01', '2026-11-03', 'ĐK', 'Sáng')], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng', { ra: null, gio: 0 })]), i = it(R)[0];
  ok(kieu(R) === 'khac_cs' && /bổ sung giờ ra/.test(i.text) && R.rieng.thieuRa.length === 0, `38. khác chi nhánh mà HRM còn thiếu giờ ra: câu việc ghi luôn "bổ sung giờ ra" (${i?.text})`);
  const R2 = so([w(1, 'NV01', '2026-11-03', 'ĐK', 'Sáng')], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng')]); ok(!/bổ sung giờ ra/.test(it(R2)[0].text), '39. khác chi nhánh, HRM đủ giờ ra: không nhắc giờ ra'); }
// ---------- bảng hai cột Web | HRM + báo lệch giờ từ 30 phút (anh Tiến 09/12: "đối soát xem chấm công trên web và trên HRM lệch như nào để kiểm tra trước")
const W1 = [w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng')];
{ const R = so(W1, [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng', { vao: '07:50', ra: '12:31' })]), i = it(R)[0];
  ok(kieu(R) === 'gio_it' && /HRM ít giờ hơn web/.test(i.text) && /vào muộn hơn 1 giờ 5 phút/.test(i.ghi) && R.dem.gio_it === 1 && R.dem.khop === 1 && R.conLech === 0 && R.conGio === 1, `45. HRM vào muộn hơn web 65 phút: báo "HRM ít giờ hơn web" (${i?.text} · ${i?.ghi})`);
  ok(i.web?.cs === 'LHP' && i.web.ca === 'Sáng' && i.web.in === '06:45' && i.web.out === '12:30' && i.hrm?.cs === 'LHP' && i.hrm.ten === 'Ca Sáng' && i.hrm.vao === '07:50' && i.hrm.ra === '12:31', `46. mỗi dòng mang đủ hai bên: web ghi gì, HRM ghi gì (${JSON.stringify([i.web, i.hrm])})`); }
{ const R = so(W1, [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng', { vao: '06:50', ra: '13:45' })]), i = it(R)[0];
  ok(it(R).length === 0 && R.rieng.gioNho.length === 1 && R.rieng.gioNho[0].it === false && /ra muộn hơn 1 giờ 15 phút/.test(R.rieng.gioNho[0].noi) && R.conGio === 0 && R.conLech === 0, `47. HRM nhiều giờ hơn web (anh Tiến 09/12 đêm: "gập lệch giờ đi"): không thành dòng, nằm ở phần gập, vẫn ghi rõ số phút (${JSON.stringify(R.rieng.gioNho)})`); }
{ const R = so(W1, [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng', { vao: '07:20', ra: '12:31' })]), x = R.rieng.gioNho[0];
  ok(it(R).length === 0 && R.rieng.gioNho.length === 1 && x.it === true && x.code === 'NV01' && x.cs === 'LHP' && x.vao === '07:20' && /vào muộn hơn 35 phút/.test(x.noi) && R.conGio === 0 && R.dem.khop === 1, `47b. HRM ít giờ hơn web nhưng dưới 1 tiếng (35 phút): gập, không thành dòng (${JSON.stringify(x)})`); }
{ const R = so(W1, [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng', { vao: '07:45', ra: '12:31' })]);
  ok(kieu(R) === 'gio_it' && R.rieng.gioNho.length === 0, `47c. HRM ít hơn đúng 60 phút: hiện thành dòng (${kieu(R)})`); }
{ const R = so(W1, [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng', { vao: '07:14', ra: '12:01' })]);
  ok(it(R).length === 0 && R.conGio === 0, `48. lệch 29 phút: chưa báo (${kieu(R)})`); }
{ const R = so(W1, [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng', { vao: '06:00', ra: '11:25' })]);
  ok(kieu(R) === 'gio_it', `49. vừa vào sớm vừa ra sớm: xếp vào "HRM ít giờ hơn" vì có phần thiếu (${kieu(R)})`); }
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Chiều', { in: '15:00', out: '17:30' }), w(1, 'NV01', '2026-11-03', 'LHP', 'Tối', { in: '17:30', out: '23:00' })], [h('NV01', '2026-11-03', 'LHP', 'Full time ca tối', { vao: '14:55', ra: '23:05' })]);
  ok(it(R).length === 0 && R.dem.khop === 2, `50. một dòng Full time của HRM ứng với hai ca web liền nhau: so giờ vào đầu – giờ ra cuối, không báo bừa (${kieu(R)})`); }
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng'), w(2, '2', '2026-11-04', 'ĐK', 'Sáng')], [h('002', '2026-11-05', 'HS', 'Ca tối', { vao: '17:31', ra: '23:02' })], [], TONG), a = it(R);
  const th = a.find((i) => i.kieu === 'thieu_hrm' && i.d === '2026-11-03'), tu = a.find((i) => i.kieu === 'thua_hrm');
  ok(th && th.web?.cs === 'LHP' && th.hrm === null && th.khoa === true && tu && tu.web === null && tu.hrm?.cs === 'HS' && tu.hrm.vao === '17:31', `51. web có / HRM không → cột HRM trống; HRM có / web không → cột web trống (${JSON.stringify([th?.web, th?.hrm, tu?.web, tu?.hrm])})`); }
{ const R = soCc(W1, [], [c('NV01', '2026-11-03', 'LHP', 'Ca Sáng', true)]), i = it(R)[0];
  ok(i.hrm?.quen === true && i.hrm.cs === 'LHP' && i.web?.ca === 'Sáng', '52. quên chấm công: cột HRM ghi có ca, chưa chấm công'); }
{ const R0 = so(W1, [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng', { vao: '07:50', ra: '12:31' })]), R = so(W1, [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng', { vao: '07:50', ra: '12:31' })], [it(R0)[0].k]);
  ok(it(R)[0].xong === true && R.conGio === 0 && R.tong === 1, '53. tích "đã xem" dòng lệch giờ: lưu được, hết đếm'); }
{ const R = soCc([w(1, 'NV01', '2026-11-03', 'LHP', 'Chiều', { in: '13:00', out: '17:30' }), w(1, 'NV01', '2026-11-03', 'LHP', 'Tối', { in: '17:30', out: '23:00' })], [], [c('NV01', '2026-11-03', 'LHP', 'Ca tối', true)]), a = it(R).find((i) => i.ca === 'Chiều'), b = it(R).find((i) => i.ca === 'Tối');
  ok(a.kieu === 'thieu_hrm' && !/xếp nhầm/.test(a.ghi) && a.phat === undefined && b.kieu === 'quen_cc', `58. ca quên chấm công đã ứng đúng với một ca web khác trong ngày thì không đem gán "xếp nhầm" cho ca thiếu (một dòng HRM không tính hai lần) (${a.ghi})`); }

// ---------- xếp lịch quán này nhưng về quán khác làm (tệp 300, anh Tiến 09/12: "xếp làm lela nhưng về lhp làm cần ghi rõ hơn")
const WL = [{ ...w(1, 'NV01', '2026-11-23', 'LHP', 'Tối', { in: '17:30', out: '23:00' }), lich: 'LL' }];
{ const R = soCc(WL, [], [c('NV01', '2026-11-23', 'LL', 'Ca tối', true)]), i = it(R)[0];
  ok(it(R).length === 1 && i.kieu === 'doi_quan' && /chuyển ca Tối từ LL sang LHP rồi bổ sung chấm công 17:30–23:00/.test(i.text) && i.web.lich === 'LL' && i.hrm?.cs === 'LL' && i.hrm.quen === true && /Lịch ở LL nhưng về LHP làm/.test(i.ghi) && !/xếp nhầm/.test(i.ghi) && i.khoa === true && R.dem.doi_quan === 1 && R.conLech === 1, `60. lịch LL, về LHP làm, HRM vẫn xếp LL quên chấm công: nhãn Đổi quán, chỉ rõ chuyển ca (${i?.kieu} · ${i?.text} · ${i?.ghi})`);
  const R0 = soCc([w(1, 'NV01', '2026-11-23', 'LHP', 'Tối', { in: '17:30', out: '23:00' })], [], [c('NV01', '2026-11-23', 'LL', 'Ca tối', true)]);
  ok(it(R0)[0].kieu === 'thieu_hrm' && it(R0)[0].k === i.k, `61. khoá của dòng Đổi quán giữ như dòng Thêm công cũ — dấu "để nguyên" đã tích không mất (${i.k} / ${it(R0)[0].k})`); }
{ const R = soCc(WL, [], [c('NV01', '2026-11-23', 'LHP', 'Ca tối', true)]), i = it(R)[0];
  ok(i.kieu === 'quen_cc' && i.web.lich === 'LL', `62. HRM đã xếp đúng quán làm, chỉ quên chấm công: vẫn là Quên chấm công, ô Web có ghi lịch gốc (${i?.kieu})`); }
{ const R = so(WL, [h('NV01', '2026-11-23', 'LL', 'Ca tối', { vao: '17:31', ra: '23:02' })]), i = it(R)[0];
  ok(i.kieu === 'khac_cs' && i.web.lich === 'LL' && i.hrm.cs === 'LL', `63. HRM chấm công ở quán cũ: Khác chi nhánh, ô Web ghi lịch gốc (${i?.kieu})`); }
{ const R = so(WL, [], [], TONG), i = it(R)[0];
  ok(i.kieu === 'thieu_hrm' && /Lịch ở LL nhưng về LHP làm/.test(i.ghi), `64. chưa chọn Bảng chấm công: vẫn Thêm công, ghi chú nhắc lịch ở LL (${i?.ghi})`); }
{ const R = soCc(WL, [], []), i = it(R)[0];
  ok(i.kieu === 'thieu_hrm' && i.web.lich === 'LL', `65. HRM không xếp ca nào ở quán cũ: Thêm công như cũ, ô Web ghi lịch gốc (${i?.kieu})`); }
{ const R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng')], [], [], TONG); ok(it(R)[0].web.lich === '', '66. ca thường (máy chủ cũ chưa trả ô lich): không ghi gì thêm'); }

// 67–68. (10/12) người đang làm cả tháng không có dòng Bảng công: có danh sách nhân viên (ds) thì vẫn so, không rơi vào "mã chỉ có trên HRM"
{ const H = [h('NV09', '2026-11-03', 'LHP', 'Ca Sáng'), h('NV09', '2026-11-04', 'LLB', 'Ca Sáng')], DS = [{ id: 9, code: 'NV09', name: 'Chín' }, { id: 1, code: 'NV01', name: 'Khác tên' }];
  const A = soCaHrm([], L(H), { thang: '2026-11', nguoi: NG }), B = soCaHrm([], L(H), { thang: '2026-11', nguoi: NG, ds: DS });
  ok(A.rieng.ngoaiWeb.length === 1 && !A.lech.length, '67. không có ds: mã chỉ có trên HRM (như cũ)');
  const p = B.lech.find((x) => x.e === 9);
  ok(!B.rieng.ngoaiWeb.length && p && p.name === 'Chín' && p.items.length === 1 && p.items[0].kieu === 'thua_hrm' && B.rieng.box === 1, `68. có ds: người 9 có khung, ca LHP thành "HRM có, web không", ca Box vẫn để riêng (${JSON.stringify(p?.items?.map((i) => i.kieu))} · box ${B.rieng.box})`);
  ok(soCaHrm([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng')], L([h('NV01', '2026-11-03', 'LHP', 'Ca Sáng')]), { thang: '2026-11', nguoi: NG, ds: DS }).lech.length === 0, '69. ds không ghi đè người đã có trong Bảng công / ca web'); }
// 70–71. (10/12 anh Tiến) ca trả tiền mặt: giữ từng ca + làm hộ ai (lấy từ dòng nghỉ / làm thay) để bước ③ hiện rõ
{ const TG = { 'Lương tổng hợp theo chu kỳ': [['Kỳ lương', 'STT', 'Mã nhân viên', 'Nhân viên', 'Lương cơ bản'], ['11', 1, 'NV01', 'Hrm NV01', 20000]] };
  const W = [w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng', { tm: true }), w(3, 'NV03', '2026-11-20', 'HS', 'Tối', { tm: true }), { ...w(3, 'NV03', '2026-11-21', 'HS', 'Sáng', { tm: true }), r: 2003 }];   // mỗi ca một phiếu ca
  const COV = [{ report_id: 1003, helper_id: 3, absent_id: 20, absent: 'NV20 – Người Nghỉ', reason_label: 'Tự tìm người thay' }, { report_id: 9999, helper_id: 3, absent_id: 21, absent: 'NV21 – Khác' }, { report_id: 1003, helper_id: 3, absent_id: 22, absent: 'NV22 – Người Hai', reason_label: 'Tự tìm người thay' }];
  const R = soCaHrm(W, L([], TG), { thang: '2026-11', nguoi: NG, cov: COV }), t = R.rieng.tmCa, a = t.find((x) => x.e === 3 && x.d === '2026-11-20');
  ok(R.rieng.tm === 3 && t.length === 3 && a?.ho?.ten === 'Người Nghỉ, Người Hai' && a.ho.nv === 'NV20 – Người Nghỉ · NV22 – Người Hai' && a.ho.ly === 'Tự tìm người thay' && a.cs === 'HS' && a.in === '06:45', `70. ca tiền mặt: đủ từng ca, ca làm hộ ghi tên người nghỉ + lý do (${JSON.stringify(a)})`);
  ok(t.filter((x) => x.ho).length === 1 && !t.find((x) => x.d === '2026-11-21').ho, '71. dòng làm thay khác ca / khác người không gắn nhầm'); }
// 72–73. ca phát sinh anh thêm tay trên HRM (10/12): khung giờ in trong file ngắn nhưng chấm công 12:30 – 14:30, 2 giờ → phải đem so
{ const P = h('NV01', '2026-11-03', 'LHP', 'Ca phát sinh', { tg: '12:30 - 12:46', vao: '12:30', ra: '14:30', gio: 2 });
  let R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng'), { ...w(1, 'NV01', '2026-11-03', 'LHP', 'Chiều', { in: '12:30', out: '14:30' }), r: 2001 }], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng'), P]);
  ok(R.rieng.psNgan === 0 && R.dem.khop === 2 && !kieu(R).includes('thieu_hrm'), `72. ca thêm tay 2 giờ ghép với ca Chiều của web, không còn báo HRM chưa có ca (${kieu(R)} ${JSON.stringify(R.dem)})`);
  R = so([w(1, 'NV01', '2026-11-03', 'LHP', 'Sáng')], [h('NV01', '2026-11-03', 'LHP', 'Ca Sáng'), P]);
  ok(R.rieng.psNgan === 0 && kieu(R) === 'thua_hrm', `73. HRM thêm ca 2 giờ mà web không có ca đó: báo HRM có, web không (${kieu(R)})`); }
console.log(hong.length ? `HỎNG ${hong.length}/${n}:\n- ${hong.join('\n- ')}` : `ĐẠT ${n}/${n}`);
process.exit(hong.length ? 1 : 0);
