// Bài thử phần tính "Nghỉ có trừ lương / phạt" (web ↔ HRM). Chạy: node kiem_tra/bang_cong_hrm_nghi_tinh.mjs
import { soNghiHrm } from '../docs/js/bang_cong_hrm_nghi_tinh.js';

let dat = 0, tong = 0;
const ok = (c, m) => { tong += 1; if (c) dat += 1; else console.log('LỖI', m); };
const NG = [{ employee_id: 1, code: '001', name: 'A' }, { employee_id: 2, code: '002', name: 'B' }, { employee_id: 3, code: '003', name: 'C', pay_cash: true }];
const cv = (o) => ({ id: 1, date: '2026-11-05', branch: 'LHP', shift: 'Sáng', absent_id: 1, absent: '001 – A', helper_id: 2, helper: '002 – B', reason: 'tu_tim', reason_label: 'Tự tìm người thay',
  approved: true, nghi_tinh: true, thay_tinh: true, x2: false, hours: 5, fine: 0, deduct_hours: 0, ...o });
const caH = (o) => ({ ma: '1', d: '2026-11-05', cs: 'Milano coffee LHP', tenCa: 'Ca Sáng', ps: false, tg: '06:45 - 12:30', vao: '06:45', ra: '12:31', gio: 5, ...o });
const L = (ca = [], phieu = []) => ({ nv: { 1: { ma: '001', luong: { 20000: 1 }, ngay: {} }, 2: { ma: '002', luong: { 22000: 1 }, ngay: { '2026-11-05': 22000 } } }, phieu, ca, caDu: true, thang: ['2026-11'] });
const ph = (o) => ({ ma: '1', tru: true, ngay: '2026-11-05', tien: 200000, cs: 'Milano coffee LHP', ...o });
const mot = (R, nhom = 'tru') => R[nhom][0];

// 1–3. phân nhóm
{ const R = soNghiHrm([cv({ id: 1 }), cv({ id: 2, reason: 'bo_ca', reason_label: 'Bỏ ca', fine: 200000 }), cv({ id: 3, reason: 'nho_ql', reason_label: 'Nhờ quản lý tìm người' }), cv({ id: 4, approved: false }), cv({ id: 5, absent_id: null })], NG, L());
  ok(R.tru.length === 2 && R.khong.length === 1 && R.chua.length === 1, `1. chia nhóm: có trừ / phạt 2, không trừ 1, chưa duyệt 1; dòng không có người nghỉ thì bỏ (${R.tru.length}/${R.khong.length}/${R.chua.length})`);
  ok(R.dem.phat === 1 && R.dem.tru === 1 && R.dem.khong === 1 && R.dem.chua === 1, '2. đếm đúng từng loại');
  ok(R.dem.lyDo['Tự tìm người thay'] === 1, '3. ca không trừ đếm theo lý do'); }
// 4. phạt bỏ ca: số tiền = fine; HRM chưa có phiếu
{ const i = mot(soNghiHrm([cv({ reason: 'bo_ca', fine: 200000 })], NG, L()));
  ok(i.muc.length === 1 && i.muc[0].loai === 'phat' && i.muc[0].tien === 200000 && i.muc[0].phieu === 'chua' && i.lech.includes('thieu_phieu'), `4. phạt 200.000đ, HRM chưa có phiếu → báo thiếu phiếu (${JSON.stringify(i.muc)})`); }
// 5. HRM đã có phiếu trừ đúng mã, ngày, số tiền
{ const i = mot(soNghiHrm([cv({ reason: 'bo_ca', fine: 200000 })], NG, L([], [ph()])));
  ok(i.muc[0].phieu === 'co' && !i.lech.length, '5. HRM đã có phiếu trừ đúng tiền → khớp'); }
// 6. một phiếu HRM chỉ khớp một ca
{ const R = soNghiHrm([cv({ id: 1, reason: 'bo_ca', fine: 200000 }), cv({ id: 2, shift: 'Chiều', reason: 'bo_ca', fine: 200000 })], NG, L([], [ph()]));
  ok(R.tru.filter((i) => i.muc[0].phieu === 'co').length === 1 && R.dem.thieuPhieu === 1, '6. hai ca phạt cùng ngày, HRM mới có một phiếu → còn thiếu một'); }
// 7. HRM có phiếu trừ cùng ngày nhưng khác tiền
{ const i = mot(soNghiHrm([cv({ reason: 'bo_ca', fine: 200000 })], NG, L([], [ph({ tien: 100000 })])));
  ok(i.muc[0].phieu === 'khac' && i.muc[0].khacTien === 100000 && i.lech.includes('thieu_phieu'), '7. HRM có phiếu trừ cùng ngày nhưng khác tiền → báo khác tiền'); }
// 8. phiếu CỘNG không tính là phiếu trừ
{ const i = mot(soNghiHrm([cv({ reason: 'bo_ca', fine: 200000 })], NG, L([], [ph({ tru: false })])));
  ok(i.muc[0].phieu === 'chua', '8. phiếu cộng tiền cùng số không tính'); }
// 9. nhờ quản lý tìm, người thay x2 → trừ = giờ x2 × lương giờ của người thay
{ const i = mot(soNghiHrm([cv({ reason: 'nho_ql', x2: true, hours: 5 })], NG, L([], [ph({ tien: 110000 })])));
  ok(i.muc[0].loai === 'tru' && i.muc[0].tien === 110000 && i.muc[0].phieu === 'co', `9. trừ bằng tiền x2 của người thay: 5 giờ × 22.000 = 110.000 (${JSON.stringify(i.muc)})`); }
// 10. nhờ quản lý tìm, người thay không x2 → 150.000
{ const i = mot(soNghiHrm([cv({ reason: 'nho_ql', x2: false })], NG, L()));
  ok(i.muc[0].loai === 'tru' && i.muc[0].tien === 150000, '10. người thay không x2 → trừ 150.000đ'); }
// 11. không tính được tiền (không có lương giờ người thay)
{ const i = mot(soNghiHrm([cv({ reason: 'nho_ql', x2: true, helper_id: 9, helper: '009 – Z' })], NG, L()));
  ok(i.muc[0].tien == null && i.muc[0].phieu === 'khong_ro', '11. không có lương giờ người thay → chưa tính được tiền'); }
// 12. nghi_tinh = false → không trừ không phạt
{ const R = soNghiHrm([cv({ reason: 'bo_ca', fine: 200000, nghi_tinh: false })], NG, L());
  ok(R.tru.length === 0 && R.khong.length === 1, '12. dòng Chủ bỏ không tính (nghi_tinh = false) → không trừ, không phạt'); }
// 13–16. chấm công của người nghỉ trên HRM
{ const i = mot(soNghiHrm([cv({ reason: 'bo_ca', fine: 200000 })], NG, L([caH()], [ph()])));
  ok(i.hrm.cong === 'co' && i.hrm.vao === '06:45' && i.lech.includes('co_cong'), '13. web ghi nghỉ mà HRM vẫn có công ca đó → lệch'); }
{ const i = mot(soNghiHrm([cv({ reason: 'bo_ca', fine: 200000 })], NG, L([caH({ tenCa: 'Ca tối', tg: '17:30 - 23:00', vao: '17:30', ra: '23:00' }), caH({ cs: 'Milano Coffee Hồ Sen' }), caH({ d: '2026-11-06' }), caH({ ma: '2' })], [ph()])));
  ok(i.hrm.cong === 'khong' && !i.lech.length, '14. HRM có công ca khác / cơ sở khác / ngày khác / người khác → không tính'); }
{ const i = mot(soNghiHrm([cv({ reason: 'bo_ca', fine: 200000 })], NG, L([caH({ ra: '' })], [ph()])));
  ok(i.hrm.cong === 'thieu_ra' && i.lech.includes('co_cong'), '15. HRM có giờ vào, thiếu giờ ra → vẫn báo'); }
{ const cc = [{ ma: '1', d: '2026-11-05', cs: 'Milano coffee LHP', tenCa: 'Ca Sáng', tg: '06:45 - 12:30', quen: true, vao: '', ra: '' }];
  const i = mot(soNghiHrm([cv({ reason: 'bo_ca', fine: 200000 })], NG, L([], [ph()]), cc));
  ok(i.hrm.cong === 'quen' && !i.lech.length, '16. có Bảng chấm công: HRM có lịch, không chấm công → khớp với web ghi nghỉ'); }
// 17. ca không trừ không phạt mà HRM vẫn có công → cũng đánh dấu lệch
{ const R = soNghiHrm([cv({})], NG, L([caH()]));
  ok(R.khong[0].lech.includes('co_cong') && R.dem.coCong === 1, '17. nghỉ không trừ mà HRM vẫn có công → đếm lệch'); }
// 18. người trả tiền mặt → không lập phiếu trên HRM
{ const i = mot(soNghiHrm([cv({ absent_id: 3, absent: '003 – C', reason: 'bo_ca', fine: 200000 })], NG, L()));
  ok(i.tm && i.muc[0].phieu === 'tm' && !i.lech.includes('thieu_phieu'), '18. người trả lương tiền mặt: không đòi phiếu trên HRM'); }
// 19. chưa có file HRM
{ const i = mot(soNghiHrm([cv({ reason: 'bo_ca', fine: 200000 })], NG, null));
  ok(i.muc[0].tien === 200000 && i.muc[0].phieu === 'khong_ro' && i.hrm.cong === 'khong_ro' && !i.lech.length, '19. chưa có file HRM: vẫn liệt kê phía web, cột HRM để trống'); }
// 20. xếp theo ngày, có mã + tên người nghỉ và tên người thay
{ const R = soNghiHrm([cv({ id: 2, date: '2026-11-09', reason: 'bo_ca', fine: 200000 }), cv({ id: 1, date: '2026-11-02', reason: 'bo_ca', fine: 200000 })], NG, L());
  ok(R.tru[0].d === '2026-11-02' && R.tru[0].code === '001' && R.tru[0].name === 'A' && R.tru[0].thay === 'B' && R.tru[0].cs === 'LHP' && R.tru[0].ca === 'Sáng', '20. xếp theo ngày; có mã, tên người nghỉ, người thay, cơ sở, ca'); }
// 21. vừa trừ vừa có giờ trừ: ghi giờ trừ
{ const i = mot(soNghiHrm([cv({ reason: 'nho_ql', deduct_hours: 2 })], NG, L()));
  ok(i.gioTru === 2, '21. có giờ bị trừ thì ghi lại'); }

// 22. gợi ý phiếu trừ khác của người đó trong tháng
{ const i = mot(soNghiHrm([cv({ reason: 'bo_ca', fine: 200000 })], NG, L([], [ph({ ngay: '2026-11-19', tien: 400000 }), ph({ ma: '2', ngay: '2026-11-20' })])));
  ok(i.muc[0].phieu === 'chua' && i.phieuKhac.length === 1 && i.phieuKhac[0].ngay === '2026-11-19' && i.phieuKhac[0].tien === 400000, '22. thiếu phiếu: kèm các phiếu trừ khác ngày của chính người đó trong file HRM'); }

console.log(dat === tong ? `ĐẠT ${dat}/${tong}` : `HỎNG ${tong - dat}/${tong}`);
if (dat !== tong) process.exit(1);
