// Bài thử HRM giả (kiem_tra/that/hrm_gia.mjs — Chốt lương theo ngày, Task 9): file HRM sau khi máy làm việc phải giống file HRM thật
// đọc qua docLuongHrm, và web phải "thấy" việc đó (thayTren). Mã, tên, số tiền đều giả.
// Chạy: node kiem_tra/that/hrm_gia_thu.mjs
import { docLuongHrm } from '../../docs/js/bang_cong_hrm_tinh.js';
import { thayTren, timMaSo } from '../../docs/js/hrm_tuan_tinh.js';
import { apDungViec, doiGia } from './hrm_gia.mjs';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const J = (x) => JSON.stringify(x);
const eq = (a, b, m) => ok(J(a) === J(b), `${m} — được ${J(a)}, mong ${J(b)}`);

// ---- file HRM giả như "Báo cáo lương" (docLuongHrm đọc): 3 ca + 4 ngày + 1 phiếu
const LHP = 'Milano coffee LHP', DK = 'Milano Coffee Đông Khê', HS = 'Milano Coffee Hồ Sen';
const DAU_CA = ['Mã nhân viên', 'Nhân viên', 'Ngày', 'Chi nhánh', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc', 'Giờ check-in thực tế', 'Giờ check-out thực tế',
  'Số giờ làm việc quy đổi', 'Mức lương tính công', 'Lương', 'Phụ cấp ca', 'Thực nhận', 'Phạt Quên checkin', 'Phạt Quên checkout'];
const DAU_NGAY = ['Mã nhân viên', 'Nhân viên', 'Ngày', 'Chi nhánh', 'Giờ tính lương', 'Lương ngày', 'Tổng số tiền phụ cấp', 'Phiếu cộng tiền', 'Tổng số tiền phạt', 'Phiếu trừ tiền', 'Thực nhận'];
const DAU_PHIEU = ['Mã nhân viên', 'Nhân viên', 'Loại phiếu', 'Ngày áp dụng', 'Giá trị', 'Phạm vi', 'Tên phiếu', 'Ghi chú'];
// sua: đè dòng ca / ngày theo mã (để dựng file HRM "sau khi bù giờ" cho G3)
const file = ({ ca = {}, ngay = {} } = {}) => ({
  'Lương theo ca': [DAU_CA,
    ca['901'] || ['901', 'Nhân viên Một', '05/12/2026', LHP, 'Ca Sáng', 'Ca thường', '06:45 - 12:30', '06:50', '12:30', '5.67', '20000', '113400', '0', '113400', '0', '0'],
    ca['902'] || ['902', 'Nhân viên Hai', '06/12/2026', LHP, 'Ca full', 'Ca thường', '06:45 - 22:00', '06:55', '', '0', '20000', '0', '0', '-20000', '0', '20000'],
    ca['903'] || ['903', 'Nhân viên Ba', '07/12/2026', DK, 'CA QUẢN LÝ CHIỀU', 'Ca thường', '15:00 - 17:00', '15:10', '', '0', '25000', '0', '0', '-20000', '0', '20000']],
  'Lương theo ngày': [DAU_NGAY,
    ngay['901'] || ['901', 'Nhân viên Một', '05/12/2026', LHP, '5.67', '113400', '0', '25000', '0', '0', '138400'],
    ngay['902'] || ['902', 'Nhân viên Hai', '06/12/2026', LHP, '0', '0', '0', '0', '20000', '0', '-20000'],
    ngay['903'] || ['903', 'Nhân viên Ba', '07/12/2026', DK, '0', '0', '0', '0', '20000', '0', '-20000'],
    ngay['904'] || ['904', 'Nhân viên Bốn', '08/12/2026', HS, '0', '0', '0', '0', '200000', '0', '-200000']],
  'Phiếu cộng tiền - trừ tiền': [DAU_PHIEU, ['901', 'Nhân viên Một', 'Phiếu cộng tiền khác', '05/12/2026', '25000', LHP, 'Tiền ăn', 'Thông ca']],
});
const L = docLuongHrm(file());
const k1 = '901|2026-12-05|milano coffee lhp', k2 = '902|2026-12-06|milano coffee lhp', k3 = '903|2026-12-07|milano coffee đông khê', k4 = '904|2026-12-08|milano coffee hồ sen';
const k9 = '901|2026-12-09|milano coffee lhp';
// việc như dòng sổ máy (hrm_sua_so): ngày ở cột ngay, chi nhánh mã web
const X2 = { id: 12, k: 'x2:5001', loai: 'cong', nguon: 'x2', emp: 1, ma: '901', ten: 'Nhân viên Một', ngay: '2026-12-05', ca: 'Sáng', cs: 'LHP', tien: 99000, gc: 'x2 ca Sáng 05/12', trang: 'da_lam' };
const TRU = { id: 13, k: 'tru:5002', loai: 'tru', nguon: 'tru', emp: 1, ma: '901', ten: 'Nhân viên Một', ngay: '2026-12-05', ca: 'Sáng', cs: 'LHP', tien: 50000, gc: 'Nghỉ nhờ quản lý tìm', trang: 'da_lam' };
const LICH = { id: 41, k: 'lich:8001', loai: 'lich', nguon: 'phat', emp: 1, ma: '901', ngay: '2026-12-09', ca: 'Sáng', cs: 'LHP', tien: 200000, trang: 'da_lam' };
const TRUOC4 = { cong: 0, tru: 0, phat: 200000, gio: 0, luong: 0, pc: 0, thuc: -200000 };
const GO = { id: 21, k: 'go:7001', loai: 'lich', nguon: 'go', emp: 4, ma: '904', ngay: '2026-12-08', ca: 'Sáng', cs: 'HS', tien: 200000, trang: 'da_lam', truoc: TRUOC4 };
const GQ = { id: 22, k: 'gq:4:20261208:HS', loai: 'lich', nguon: 'gq', emp: 4, ma: '904', ngay: '2026-12-08', ca: '', cs: 'HS', tien: 200000, trang: 'da_lam', truoc: TRUOC4, go: [{ ca: 'Ca Sáng', caGio: '06:45 - 12:30' }] };
const GIO = { id: 31, k: 'gio:6001:2', loai: 'gio', nguon: 'quen', emp: 2, ma: '902', ngay: '2026-12-06', ca: 'Sáng', cs: 'LHP', tien: 0, trang: 'da_lam', gio: { ben: 'ra', gio: '22:00', cu: '', ca_hrm: 'Ca full' } };
const GIO_QL = { id: 32, k: 'gio:6002:3', loai: 'gio', nguon: 'quen', emp: 3, ma: '903', ngay: '2026-12-07', ca: 'Chiều', cs: 'ĐK', tien: 0, trang: 'da_lam', gio: { ben: 'ra', gio: '20:04', cu: '', ca_hrm: 'CA QUẢN LÝ CHIỀU' } };
const anh = J(L);
const mot = (A, ma) => A.ca.find((h) => h.ma === ma);

// G1. việc x2 99.000 id 12 → phiếu cộng 99.000 đúng người · ngày · chi nhánh, ghi chú "… · M12"; việc trừ → phiếu trừ; số ngày HRM cộng / trừ theo; web thấy cả hai
{ const A = apDungViec(L, [X2, TRU]), p = A.phieu.find((x) => timMaSo(x.ghi) === 12), q = A.phieu.find((x) => timMaSo(x.ghi) === 13);
  ok(p && p.tien === 99000 && !p.tru && p.ma === '901' && p.ngay === '2026-12-05' && p.cs === LHP && /· M12$/.test(p.ghi) && /^x2 ca Sáng/.test(p.ghi), `G1a. phiếu cộng M12 (${J(p)})`);
  ok(q && q.tien === 50000 && q.tru === true && q.cs === LHP, `G1b. phiếu trừ M13 (${J(q)})`);
  eq(A.ngayTien[k1], { gio: 5.67, luong: 113400, pc: 0, cong: 124000, phat: 0, tru: 50000, thuc: 187400 }, 'G1c. số ngày HRM: cộng 25.000 + 99.000, trừ 50.000');
  eq(thayTren(A, [X2, TRU], []).sort(), [12, 13], 'G1d. web thấy hai phiếu trên HRM giả'); }

// G2. thêm lịch (nguồn phạt) → HRM tự phạt 200.000; gỡ lịch một ca / gỡ mọi lịch ở quán → phạt về 0, web thấy việc gỡ
{ const A = apDungViec(L, [LICH]);
  ok(A.phatQuen[k9] === 200000 && A.ngayTien[k9]?.phat === 200000 && A.ngayTien[k9]?.thuc === -200000, `G2a. thêm lịch → phạt 200.000 (${J(A.phatQuen[k9])} · ${J(A.ngayTien[k9])})`);
  ok(L.phatQuen[k4] === 200000, `G2b. file gốc có phạt 200.000 của 904 (${J(L.phatQuen)})`);
  const B = apDungViec(L, [GO]);
  ok(!(B.phatQuen[k4] > 0) && !(B.ngayTien[k4]?.phat > 0), `G2c. gỡ lịch một ca → phạt về 0 (${J(B.phatQuen[k4])} · ${J(B.ngayTien[k4])})`);
  eq(thayTren(B, [GO], []), [21], 'G2d. web thấy việc gỡ lịch một ca');
  const C = apDungViec(L, [GQ]);
  ok(!(C.phatQuen[k4] > 0), `G2e. gỡ mọi lịch ở quán → phạt về 0 (${J(C.phatQuen[k4])})`);
  eq(thayTren(C, [GQ], []), [22], 'G2f. web thấy việc gỡ mọi lịch ở quán'); }

// G3. bù giờ ra 22:00 cho ca vào 06:55 (khung 06:45 - 22:00) và ca quản lý (tính giờ thật) → giống hệt file HRM thật sau khi bù, vẫn phạt 20.000, web thấy
{ const A = apDungViec(L, [GIO, GIO_QL]);
  const S = docLuongHrm(file({
    ca: { 902: ['902', 'Nhân viên Hai', '06/12/2026', LHP, 'Ca full', 'Ca thường', '06:45 - 22:00', '06:55', '22:00', '15.08', '20000', '301600', '0', '281600', '0', '20000'],
      903: ['903', 'Nhân viên Ba', '07/12/2026', DK, 'CA QUẢN LÝ CHIỀU', 'Ca thường', '15:00 - 17:00', '15:10', '20:04', '4.9', '25000', '122500', '0', '102500', '0', '20000'] },
    ngay: { 902: ['902', 'Nhân viên Hai', '06/12/2026', LHP, '15.08', '301600', '0', '0', '20000', '0', '281600'],
      903: ['903', 'Nhân viên Ba', '07/12/2026', DK, '4.9', '122500', '0', '0', '20000', '0', '102500'] } }));
  eq(mot(A, '902'), mot(S, '902'), 'G3a. ca 06:55 bù ra 22:00 = docLuongHrm của file HRM sau khi bù');
  ok(mot(A, '902').ra === '22:00' && mot(A, '902').gio === 15.08 && mot(A, '902').phat === 20000 && mot(A, '902').qo === 20000, `G3b. giờ ra 22:00, giờ tính lương 15,08, vẫn phạt 20.000 (${J(mot(A, '902'))})`);
  eq(mot(A, '903'), mot(S, '903'), 'G3c. ca quản lý tính giờ thật 15:10 → 20:04');
  eq([A.ngayTien[k2], A.ngayTien[k3]], [S.ngayTien[k2], S.ngayTien[k3]], 'G3d. số ngày HRM = file HRM sau khi bù');
  eq(thayTren(A, [GIO, GIO_QL], []).sort(), [31, 32], 'G3e. web thấy hai việc bù giờ'); }

// G4. file gốc không đổi sau mọi việc
{ apDungViec(L, [X2, TRU, LICH, GO, GQ, GIO, GIO_QL]); doiGia(L, { ma: '901', d: '2026-12-05', cs: 'LHP', phat: 200000 });
  ok(J(L) === anh, 'G4. L gốc không đổi'); }

// G5. Hoàn lại (máy gỡ việc đã làm — mở lại ngày rồi chốt lại, bỏ tích khoản Cuối tháng): bỏ phiếu M12, bỏ phạt lịch đã thêm, gỡ lịch → phạt quay lại
{ const A = apDungViec(L, [X2, LICH, GO]), B = apDungViec(A, [{ ...X2, hoan: true }, { ...LICH, hoan: true }, { ...GO, hoan: true }]);
  ok(A.phieu.some((x) => timMaSo(x.ghi) === 12) && A.phatQuen[k9] === 200000 && !(A.phatQuen[k4] > 0), `G5·0. trước Hoàn lại: có M12, có phạt lịch thêm, hết phạt đã gỡ (${J(A.phatQuen)})`);
  ok(!B.phieu.some((x) => timMaSo(x.ghi) === 12) && B.phieu.length === L.phieu.length, `G5a. Hoàn lại phiếu → không còn M12 (${J(B.phieu)})`);
  eq(B.ngayTien[k1], L.ngayTien[k1], 'G5b. số ngày HRM về như trước');
  ok(!(B.phatQuen[k9] > 0) && B.phatQuen[k4] === 200000 && B.ngayTien[k4]?.phat === 200000, `G5c. Hoàn lại lịch → hết phạt thêm; Hoàn lại gỡ lịch → phạt quay lại (${J(B.phatQuen)})`); }

// G6. doiGia: HRM đổi số sau chốt — đặt mức HRM tự phạt người · ngày · chi nhánh (0 = bỏ phạt), số ngày theo
{ const A = doiGia(L, { ma: '901', d: '2026-12-05', cs: 'LHP', phat: 200000 });
  ok(A.phatQuen[k1] === 200000 && A.ngayTien[k1].phat === 200000 && A.ngayTien[k1].thuc === -61600, `G6a. thêm phạt 200.000 (${J(A.phatQuen[k1])} · ${J(A.ngayTien[k1])})`);
  const B = doiGia(L, { ma: '904', d: '2026-12-08', cs: 'Milano Coffee Hồ Sen', phat: 0 });
  ok(!(B.phatQuen[k4] > 0) && !(B.ngayTien[k4]?.phat > 0), `G6b. bỏ phạt (chi nhánh ghi tên HRM) (${J(B.phatQuen[k4])} · ${J(B.ngayTien[k4])})`); }

console.log(hong.length ? `HỎNG ${hong.length}/${n} ý:\n  - ${hong.join('\n  - ')}` : `ĐẠT ${n}/${n} ý`);
process.exit(hong.length ? 1 : 0);
