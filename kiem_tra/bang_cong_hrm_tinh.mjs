// Bài thử hàm thuần docs/js/bang_cong_hrm_tinh.js (thẻ "Việc cần làm trên HRM", tệp 296). Chạy: node kiem_tra/bang_cong_hrm_tinh.mjs
import { phieuHrm } from '../docs/js/bang_cong_hrm_tinh.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const R = (id, code, o = {}) => ({ employee_id: id, code, name: 'Người ' + code, pay_cash: false, am: [], ...o });
const C = (id, o) => ({ id, approved: true, date: '2026-11-03', shift: 'Sáng', branch: 'LHP', reason: 'tu_tim', reason_label: 'Tự tìm người thay', absent_id: null, absent: null,
  helper_id: null, helper: null, outsider: false, hours: 6, x2: false, fine: 0, nghi_tinh: true, thay_tinh: true, ...o });
const nv = (id, code) => ({ [`${id}`]: `${code} – Người ${code}` });
const T = { ...nv(1, 'NV01'), ...nv(2, 'NV02'), ...nv(3, 'NV03'), ...nv(4, 'NV04'), ...nv(5, 'NV05') };
const D = {
  rows: [R(1, 'NV01'), R(2, 'NV02'), R(3, 'NV03', { am: [{ report_id: 70, date: '2026-11-20', shift: 'Tối', branch: 'HS', item: 'Tiền mặt', tien: 50000 }, { report_id: 70, date: '2026-11-20', shift: 'Tối', branch: 'HS', item: 'Chuyển khoản', tien: 20000 }] }),
    R(4, 'NV04'), R(5, 'NV05', { pay_cash: true })],
  covers: [
    C(11, { reason: 'nho_ql', reason_label: 'Nhờ quản lý tìm', absent_id: 2, absent: T[2], helper_id: 1, helper: T[1], x2: true, branch: 'ĐK' }),   // cộng 1, trừ 2 bằng tiền x2
    C(12, { reason: 'nho_ql', reason_label: 'Nhờ quản lý tìm', absent_id: 3, absent: T[3], helper_id: 4, helper: T[4], x2: false }),             // trừ 3 150.000đ
    C(13, { reason: 'bo_ca', reason_label: 'Bỏ ca', absent_id: 4, absent: T[4], helper_id: 1, helper: T[1], x2: true, fine: 200000, date: '2026-11-05', branch: 'LL' }),
    C(14, { reason: 'ma_chay', reason_label: 'Ma chay', absent_id: 2, absent: T[2], helper_id: 4, helper: T[4], x2: true, date: '2026-11-07' }),   // quán chịu
    C(15, { reason: 'tu_tim', absent_id: 1, absent: T[1], helper_id: 3, helper: T[3] }),                                                        // không có phiếu
    C(16, { approved: false, reason: 'nho_ql', absent_id: 1, absent: T[1], helper_id: 3, helper: T[3], x2: true }),                             // chưa duyệt: không vào
    C(17, { reason: 'thieu_lich', helper_id: 5, helper: T[5], x2: true }),                                                                      // người trả tiền mặt
    C(18, { reason: 'thieu_lich', helper_id: null, helper: 'Khách ngoài', helper_name: 'Khách ngoài', outsider: true, x2: true }),             // người ngoài: bỏ
    C(19, { reason: 'nho_ql', absent_id: 1, absent: T[1], helper_id: 3, helper: T[3], x2: true, nghi_tinh: false, thay_tinh: false }),         // nhân sự đã đổi: không tính
    C(20, { reason: 'thieu_lich', helper_id: 2, helper: T[2], x2: true, date: '2026-11-09' }),                                                  // x2 ca trả tiền mặt
  ],
};
const X = { thong_ca: [{ employee_id: 4, date: '2026-11-10', ca: [{ shift: 'Sáng', branch: 'LL', in: '06:45', out: '12:30' }, { shift: 'Tối', branch: 'ĐK', in: '18:00', out: '22:30' }] }],
  tm_cover: [20], xong: ['tru:12'], ngoai: [] };
const P = phieuHrm(D, X);
const ng = (id) => P.hrm.concat(P.tm).find((p) => p.employee_id === id), it = (id) => ng(id)?.items || [], k = (id) => it(id).map((i) => i.k).join(',');

ok(k(1) === 'x2:11,x2:13', `1. NV01: hai phiếu cộng x2 (ĐK, LL) — ${k(1)}`);
ok(it(1)[0].branch === 'ĐK' && /6 giờ/.test(it(1)[0].text) && /bị trừ bằng tiền phiếu này/.test(it(1)[0].sub), '2. phiếu x2 ghi cơ sở của ca, giờ, ai bị trừ');
ok(/quán chịu/.test(it(4).find((i) => i.k === 'x2:14').sub), '3. ma chay x2 → quán chịu');
ok(it(2).some((i) => i.k === 'tru:11' && /Trừ bằng tiền phiếu x2 của Người NV01/.test(i.text) && /lấy từ lương ĐK/.test(i.sub)), '4. nhờ QL tìm có x2 → trừ bằng tiền phiếu x2, lương cơ sở ĐK');
ok(it(3).some((i) => i.k === 'tru:12' && i.text === 'Trừ 150.000đ' && i.xong), '5. nhờ QL tìm không x2 → trừ 150.000đ; dấu đã làm giữ lại');
ok(it(4).some((i) => i.k === 'phat:13' && /Phạt bỏ ca 200\.000đ/.test(i.text) && /lấy từ lương LL/.test(i.sub) && /quán chịu/.test(i.sub)), '6. bỏ ca: phạt 200.000đ từ lương LL, x2 người thay quán chịu');
ok(!it(4).some((i) => i.k === 'tru:13'), '7. bỏ ca: không trừ thêm bằng tiền x2 (anh chốt chỉ phạt)');
ok(!P.hrm.concat(P.tm).some((p) => p.items.some((i) => /:1[5689]$/.test(i.k))), '8. tự tìm / chưa duyệt / người ngoài / nhân sự đã đổi: không có phiếu');
ok(ng(5)?.tienMat && P.tm.includes(ng(5)) && !P.hrm.includes(ng(5)), '9. người trả lương tiền mặt để riêng');
ok(it(2).find((i) => i.k === 'x2:20')?.tm && /không lập trên HRM/.test(it(2).find((i) => i.k === 'x2:20').sub), '10. x2 của ca trả tiền mặt: ghi rõ, không tính vào việc HRM');
ok(k(3) === 'tru:12,am:3:70:1,am:3:70:2', `11. trừ âm tiền từng khoản, khoá khác nhau — ${k(3)}`);
ok(it(4).some((i) => i.k === 'tc:4:20261110' && i.branch === 'LL + ĐK' && /LL ca Sáng 06:45–12:30 · ĐK ca Tối 18:00–22:30/.test(i.sub)), '12. thông ca khác chi nhánh: ngày, hai cơ sở, giờ');
ok(P.choDuyet === 1, '13. đếm dòng chưa duyệt');
ok(P.tong === 9 && P.daXong === 1, `14. tổng việc HRM (bỏ x2 ca tiền mặt, bỏ người trả tiền mặt) — ${P.tong}/${P.daXong}`);
ok(P.dem.x2 === 3 && P.dem.tru === 2 && P.dem.phat === 1 && P.dem.am === 2 && P.dem.tc === 1, `15. đếm theo loại ${JSON.stringify(P.dem)}`);
ok(P.hrm.map((p) => p.code).join() === 'NV01,NV02,NV03,NV04', '16. xếp theo mã nhân viên');
const E = phieuHrm({ rows: [], covers: [] }, null);
ok(E.hrm.length === 0 && E.tong === 0, '17. tháng trống / máy chủ chưa có tệp 296: không lỗi');

console.log(hong.length ? `HỎNG ${hong.length}/${n}:\n- ${hong.join('\n- ')}` : `ĐẠT ${n}/${n}`);
if (hong.length) process.exit(1);
