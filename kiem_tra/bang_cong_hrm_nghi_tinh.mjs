// Bài thử phần tính "Nghỉ có trừ lương / phạt" (web ↔ HRM). Chạy: node kiem_tra/bang_cong_hrm_nghi_tinh.mjs
import { gopKhoan, gopNghi, soNghiHrm } from '../docs/js/bang_cong_hrm_nghi_tinh.js';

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
// ---- x2 của người làm thay / làm thêm (anh Tiến 09/12: "t muốn hiện ghi chú x2, hãy tìm các trường hợp tương tự để t biết")
const caB = (o) => caH({ ma: '2', ...o });
// 23. dòng nghỉ có ghi x2 của người thay và ai chịu
{ const R = soNghiHrm([cv({ id: 1, reason: 'bo_ca', fine: 200000, x2: true, hours: 5.75 }), cv({ id: 2, shift: 'Chiều', reason: 'nho_ql', x2: true, hours: 5 }), cv({ id: 3, shift: 'Tối', reason: 'bo_ca', fine: 200000 })], NG, L());
  ok(R.tru[0].x2?.gio === 5.75 && R.tru[0].x2.chiu === 'quan' && R.tru[1].x2?.chiu === 'nguoi_nghi' && !R.tru[2].x2, `23. dòng nghỉ: người thay x2 bao nhiêu giờ, quán chịu (bỏ ca) hay trừ vào người nghỉ (nhờ quản lý tìm) (${JSON.stringify(R.tru.map((i) => i.x2))})`); }
// 24. danh sách x2: mọi ca x2 đã duyệt, kể cả không gắn người nghỉ; tiền = giờ × lương giờ người làm
{ const R = soNghiHrm([cv({ id: 1, reason: 'bo_ca', fine: 200000, x2: true, hours: 5.75 }), cv({ id: 2, shift: 'Tối', absent_id: null, absent: null, reason: 'thieu_lich', reason_label: 'Thiếu lịch', x2: true, hours: 2 }), cv({ id: 3, shift: 'Chiều' })], NG, L([caB(), caB({ tenCa: 'Ca tối', tg: '17:30 - 23:00', vao: '17:30', ra: '23:00' })]));
  ok(R.x2.length === 2 && R.x2[0].code === '002' && R.x2[0].gio === 5.75 && R.x2[0].tien === 126500 && R.x2[0].thayCho === 'A' && R.x2[0].chiu === 'quan' && R.x2[1].thayCho === '' && R.x2[1].tien === 44000 && R.dem.x2 === 2,
    `24. danh sách x2: 2 ca, tiền 5,75 × 22.000 = 126.500 và 2 × 22.000 = 44.000; ca không x2 không vào (${JSON.stringify(R.x2.map((i) => [i.code, i.gio, i.tien, i.thayCho]))})`); }
// 25. HRM: người làm có công ca đó + đã có phiếu CỘNG đúng tiền → khớp
{ const R = soNghiHrm([cv({ reason: 'bo_ca', fine: 200000, x2: true, hours: 5 })], NG, L([caB()], [ph({ ma: '2', tru: false, tien: 110000 })]));
  ok(R.x2[0].hrm.cong === 'co' && R.x2[0].phieu === 'co' && !R.x2[0].lech.length, '25. HRM có công + có phiếu cộng đúng tiền → khớp'); }
// 26. HRM chưa có công của người làm thay → báo; chưa có phiếu cộng → báo
{ const R = soNghiHrm([cv({ reason: 'bo_ca', fine: 200000, x2: true, hours: 5 })], NG, L([], [ph({ ma: '2', tru: true, tien: 110000 })]));
  ok(R.x2[0].hrm.cong === 'khong' && R.x2[0].phieu === 'chua' && R.x2[0].lech.includes('thieu_cong') && R.x2[0].lech.includes('thieu_phieu') && R.dem.x2ThieuCong === 1 && R.dem.x2ThieuPhieu === 1, '26. HRM chưa có công ca x2 và chưa có phiếu cộng (phiếu trừ không tính) → báo cả hai'); }
// 27. x2 bị bỏ không tính (thay_tinh = false), người ngoài, chưa duyệt
{ const R = soNghiHrm([cv({ id: 1, x2: true, thay_tinh: false }), cv({ id: 2, shift: 'Chiều', x2: true, outsider: true }), cv({ id: 3, shift: 'Tối', x2: true, approved: false })], NG, L());
  ok(R.x2.length === 1 && R.x2[0].id === 3 && R.x2[0].duyet === false, '27. x2 Chủ bỏ không tính / người ngoài thì không vào; x2 chưa duyệt vẫn hiện, đánh dấu chưa duyệt'); }
// 28. ca x2 trả tiền mặt → không lập phiếu trên HRM
{ const R = soNghiHrm([cv({ id: 7, x2: true, hours: 5 })], NG, L([caB()]), null, { tmCover: [7] });
  ok(R.x2[0].phieu === 'tm' && !R.x2[0].lech.includes('thieu_phieu'), '28. x2 của ca trả tiền mặt: không đòi phiếu cộng trên HRM'); }
// ---- gộp nghỉ / x2 vào khung từng nhân viên của bảng đối soát (anh Tiến 09/12: "thêm vào cùng phần bên trên, kiểm tra từng nhân viên 1 là xong, k tách riêng ra")
{ const SC = { lech: [{ e: 1, code: '001', name: 'A', items: [{ k: 'lc:1:20261105:111', kieu: 'thieu_hrm', d: '2026-11-05', cs: 'LHP', ca: 'Sáng', khoa: true, xong: false }] }], dem: { thieu_hrm: 1 }, tong: 1, tongCa: 1, conLech: 1, conGio: 0 };
  const N = soNghiHrm([cv({ id: 11, date: '2026-11-02', reason: 'bo_ca', fine: 200000, x2: true, hours: 5 }), cv({ id: 12, date: '2026-11-03' }), cv({ id: 13, date: '2026-11-04', approved: false }),
    cv({ id: 14, date: '2026-11-06', absent_id: 2, absent: '002 – B', helper_id: 1, helper: '001 – A' }), cv({ id: 15, date: '2026-11-07', absent_id: 3, absent: '003 – C' })], NG, L([caH({ d: '2026-11-07', ma: '3' })]));
  const R = gopNghi(SC, N, new Set(['ngx:11']));
  const A = R.lech.find((p) => p.e === 1), B = R.lech.find((p) => p.e === 2), C = R.lech.find((p) => p.e === 3);
  ok(A.items.map((i) => i.k).join(',') === 'ngx:11,ngx:13,lc:1:20261105:111' && A.items[0].kieu === 'nghi' && A.items[0].xong === true && A.items[0].ng.id === 11 && A.items[1].kieu === 'nghi_cd' && A.items.every((i) => i.kieu === 'thieu_hrm' || i.khoa === false),
    `29. dòng nghỉ có trừ / phạt và chưa duyệt vào khung của người nghỉ, xếp theo ngày, có khoá để tích, không khoá file phiếu (${A.items.map((i) => i.k)})`);
  ok(B && B.code === '002' && B.items.length === 1 && B.items[0].k === 'x2x:11' && B.items[0].kieu === 'x2' && B.items[0].x2.gio === 5, '30. ca được x2 vào khung của NGƯỜI LÀM THAY; người chưa có trong danh sách thì thêm khung mới');
  ok(A.khong?.length === 1 && A.khong[0].id === 12 && !B.khong?.some((i) => i.id === 12) && B.khong?.length === 1 && B.khong[0].id === 14, '31. ca nghỉ không trừ không phạt: nằm trong mục gập của chính người đó');
  ok(C && C.items[0].kieu === 'nghi_cong' && C.items[0].k === 'ngx:15' && !C.khong, '32. nghỉ không trừ mà HRM vẫn có công: thành một dòng cần xem của người đó');
  ok(R.conLech === 1 && R.tongCa === 1 && R.conGio === 0 && R.tong === 5 && R.dem.nghi === 1 && R.dem.nghi_cd === 1 && R.dem.nghi_cong === 1 && R.dem.x2 === 1 && R.ng === N.dem && R.conXem === 3, `33. số lệch ca / lệch giờ giữ nguyên; đếm thêm dòng nghỉ / x2, còn 3 dòng chưa xem (${R.tong}, ${R.conXem})`);
  ok(R.lech.map((p) => p.code).join(',') === '001,002,003' && Array.isArray(R.nghiKhac) && R.nghiKhac.length === 0, '34. khung người xếp theo mã'); }
{ const SC = { lech: [], dem: {}, tong: 0, tongCa: 0, conLech: 0, conGio: 0 };
  const R = gopNghi(SC, soNghiHrm([cv({ id: 21 })], NG, L()), new Set());
  ok(R.lech.length === 0 && R.nghiKhac.length === 1 && R.tong === 0, '35. người chỉ có ca nghỉ không trừ, không lệch gì: không thêm khung, để ở mục gập cuối'); }
// ---------- HRM tự phạt ca "quên chấm công" (anh Tiến 09/12: "3/11 trên hrm báo đang bị trừ 200 do bỏ ca t phải xử lý nên t muốn phải hiện những ca cần phải xử lý như này")
const ccQ = (o) => ({ ma: '1', d: '2026-11-05', cs: 'Milano coffee LHP', tenCa: 'Ca Sáng', ps: false, tg: '06:45-12:30', quen: true, vao: '', ra: '', ...o });
const qp = (o) => ({ k: 'lc:1:20261105:119', kieu: 'quen_phat', d: '2026-11-05', cs: 'LHP', ca: 'Sáng', phu: ['Sáng'], phat: 200000, khoa: false, xong: false, hrm: { cs: 'LHP', ten: 'Ca Sáng', quen: true }, text: 'HRM đang phạt', ghi: 'web không có', ...o });
const scQ = (...q) => ({ lech: [{ e: 1, code: '001', name: 'A', items: q }], dem: { quen_phat: q.length }, tong: q.length, tongCa: 0, conLech: 0, conGio: 0 });
{ const N = soNghiHrm([cv({ id: 31 })], NG, L(), [ccQ()]), R = gopNghi(scQ(qp()), N, new Set()), A = R.lech[0], q = A.items[0];
  ok(N.khong[0].hrm.cong === 'quen' && A.items.length === 1 && q.kieu === 'quen_phat' && q.ngs?.length === 1 && q.ngs[0].id === 31 && !A.khong && R.nghiKhac.length === 0 && /Web ghi nghỉ, không phạt/.test(q.ghi) && /xoá ca/.test(q.ghi) && R.tong === 1,
    `36. web ghi nghỉ không phạt mà HRM còn xếp ca, đang tự phạt: ca nghỉ hiện ngay trong dòng "HRM đang phạt" của người đó, KHÔNG gập (${JSON.stringify(A.items.map((i) => i.kieu))} · ${q.ghi})`);
  ok(R.phatQ && R.phatQ.nghi === 1 && R.phatQ.tong === 1 && R.phatQ.tien === 200000, `37. đầu bảng đếm số ca HRM đang tự phạt và tổng tiền (${JSON.stringify(R.phatQ)})`); }
{ const N = soNghiHrm([cv({ id: 32, reason: 'bo_ca', reason_label: 'Bỏ ca', fine: 200000 })], NG, L(), [ccQ()]), R = gopNghi(scQ(qp()), N, new Set()), A = R.lech[0], i = A.items[0];
  ok(A.items.length === 1 && i.kieu === 'nghi' && i.ng.muc[0].phieu === 'hrm_tu' && i.ng.muc[0].hrmTien === 200000 && !i.ng.lech.length && N.dem.thieuPhieu === 0 && R.dem.quen_phat === 0 && R.tong === 1 && R.phatQ.khop === 1,
    `38. web phạt bỏ ca 200.000đ, HRM đã tự phạt 200.000đ ca đó: khớp — không báo thiếu phiếu phạt, không thêm dòng "HRM đang phạt" (${JSON.stringify(i.ng.muc)} · ${i.ng.lech})`); }
{ const N = soNghiHrm([cv({ id: 33, reason: 'bo_ca', reason_label: 'Bỏ ca', fine: 100000 })], NG, L(), [ccQ()]), R = gopNghi(scQ(qp()), N, new Set()), i = R.lech[0].items[0];
  ok(i.kieu === 'nghi' && i.ng.muc[0].phieu === 'hrm_tu' && i.ng.lech.join() === 'khac_phat', `39. web phạt 100.000đ mà HRM tự phạt 200.000đ: báo khác mức phạt (${i.ng.lech})`); }
{ const N = soNghiHrm([cv({ id: 34, reason: 'nho_ql', reason_label: 'Nhờ quản lý tìm người' })], NG, L(), [ccQ()]), R = gopNghi(scQ(qp()), N, new Set()), A = R.lech[0];
  ok(A.items.length === 2 && A.items.some((i) => i.kieu === 'nghi') && A.items.find((i) => i.kieu === 'quen_phat').ngs?.[0].id === 34, '40. web chỉ trừ lương (không phạt) mà HRM tự phạt thêm: giữ dòng nghỉ có trừ, thêm dòng "HRM đang phạt" kèm ca nghỉ'); }
{ const N = soNghiHrm([cv({ id: 35, shift: 'Chiều' }), cv({ id: 36, shift: 'Tối' }), cv({ id: 37, date: '2026-11-06' })], NG, L(), [ccQ({ tenCa: 'Full time ca tối', tg: '15:00-23:00' })]), R = gopNghi(scQ(qp({ ca: 'Chiều', phu: ['Chiều', 'Tối'] })), N, new Set()), A = R.lech[0];
  ok(A.items[0].ngs.map((i) => i.id).join() === '35,36' && A.khong?.length === 1 && A.khong[0].id === 37, `41. một ca Full time của HRM ứng với hai ca nghỉ trên web: cả hai hiện trong cùng dòng; ca nghỉ khác (HRM không xếp, không phạt) vẫn gập như cũ (${A.items[0].ngs.map((i) => i.id)})`); }
// ---------- khoản cộng / trừ nhập tay hiện trong khung từng người (anh Tiến 09/12: "t muốn khoản nhập tay hiện trong khung từng người")
{ const KT = [{ id: 7, e: 1, d: '2026-11-06', cs: 'LHP', cong: true, tien: 30000, ly_do: 'Mở cửa sớm' }, { id: 8, e: 2, d: '2026-11-04', cs: 'ĐK', cong: false, tien: 50000, ly_do: 'Vỡ cốc' }, { id: 9, e: 3, d: '2026-11-04', cs: 'LHP', cong: true, tien: 10000, ly_do: 'x' }];
  const SC = { lech: [{ e: 1, code: '001', name: 'A', items: [{ k: 'lc:1:20261105:111', kieu: 'thieu_hrm', d: '2026-11-05', cs: 'LHP', ca: 'Sáng', khoa: true, xong: false }] }], dem: { thieu_hrm: 1 }, tong: 1, tongCa: 1, conLech: 1, conGio: 0, conXem: 0 };
  const R = gopKhoan(SC, KT, NG, L([], [ph({ tru: false, ngay: '2026-11-06', tien: 30000 })]), new Set(['kt:8'])), A = R.lech.find((p) => p.e === 1), B = R.lech.find((p) => p.e === 2), C = R.lech.find((p) => p.e === 3), a = A.items[1], b = B.items[0];
  ok(A.items.length === 2 && a.k === 'kt:7' && a.kieu === 'khoan' && a.them === true && a.khoa === false && a.kt.phieu === 'co' && a.kt.ly_do === 'Mở cửa sớm' && a.xong === false,
    `42. khoản nhập tay vào khung của đúng người, xếp theo ngày; HRM đã có phiếu y hệt thì ghi "đã có" (${JSON.stringify(A.items.map((i) => i.k))} · ${a.kt?.phieu})`);
  ok(B && B.code === '002' && b.kt.phieu === 'chua' && b.xong === true && b.kt.cong === false && C.items[0].kt.phieu === 'tm', `43. người chưa có khung thì thêm khung; HRM chưa có phiếu → "chưa"; đã tích thì giữ dấu; người trả tiền mặt không lập phiếu (${b.kt?.phieu} · ${C.items[0].kt.phieu})`);
  ok(R.dem.khoan === 3 && R.tong === 4 && R.conLech === 1 && R.tongCa === 1 && R.conXem === 2 && R.lech.map((p) => p.code).join() === '001,002,003', `44. đếm thêm khoản, không đổi số lệch ca đang khoá file phiếu (${R.tong} · ${R.conXem})`);
  const R0 = gopKhoan({ lech: [], dem: {}, tong: 0 }, [], NG, null, new Set()); ok(R0.lech.length === 0 && !R0.dem.khoan, '45. không có khoản nào thì không đổi gì');
  ok(gopKhoan({ lech: [], dem: {}, tong: 0 }, [KT[0]], NG, null, new Set()).lech[0].items[0].kt.phieu === 'khong_ro', '46. chưa có file HRM thì chưa biết HRM có phiếu chưa'); }

console.log(dat === tong ? `ĐẠT ${dat}/${tong}` : `HỎNG ${tong - dat}/${tong}`);
if (dat !== tong) process.exit(1);
