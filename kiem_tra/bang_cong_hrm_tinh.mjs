// Bài thử hàm thuần docs/js/bang_cong_hrm_tinh.js (thẻ "Việc cần làm trên HRM", tệp 296). Chạy: node kiem_tra/bang_cong_hrm_tinh.mjs
import './_dem_jsc.js';   // jsc không có console / process
import { docLuongHrm, docMauHrm, dyK, fileHrm, luongGio, maGon, phieuHrm, phieuTrangThai } from '../docs/js/bang_cong_hrm_tinh.js';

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
const tc = (emp, date, ...ca) => ({ employee_id: emp, date, ca: ca.map(([report_id, branch, shift, i, o, gio]) => ({ report_id, branch, shift, in: i, out: o, gio })) });
const X = { thong_ca: [tc(4, '2026-11-10', [61, 'LL', 'Sáng', '06:45', '12:30', '5.75'], [62, 'ĐK', 'Tối', '18:00', '22:30', '4.50']),          // 2 chi nhánh, 10,25 giờ → 12.500 × 2
    tc(1, '2026-11-11', [63, 'LL', 'Sáng', '06:45', '10:00', 3.25], [64, 'ĐK', 'Tối', '18:00', '22:00', 4]),                                    // 7,25 giờ: chưa đủ 8 tiếng
    tc(1, '2026-11-12', [65, 'LHP', 'Sáng', '06:45', '12:30', 5.75], [66, 'LHP', 'Chiều', '12:30', '17:30', 5], [67, 'HS', 'Tối', '17:30', '23:00', 5.5]),   // LHP đủ 2 ca: HRM tự cộng
    tc(2, '2026-11-13', [68, 'LL', 'Sáng', '06:45', '12:30', 5.75], [69, 'ĐK', 'Chiều', '12:30', '17:30', 5], [70, 'LHP', 'Tối', '17:30', '23:00', 5.5])],   // 3 chi nhánh → mỗi ca 20.000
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
ok(it(4).some((i) => i.k === 'tc:4:20261110:61' && i.branch === 'LL' && i.tien === 12500 && /12\.500đ/.test(i.text) && /LL ca Sáng 06:45–12:30 · ĐK ca Tối 18:00–22:30/.test(i.sub))
  && it(4).some((i) => i.k === 'tc:4:20261110:62' && i.branch === 'ĐK' && i.tien === 12500), '12. thông ca 2 chi nhánh, đủ 8 tiếng: mỗi chi nhánh một phiếu 12.500đ');
ok(!it(1).some((i) => i.loai === 'tc'), '12b. chưa đủ 8 tiếng / đã có chi nhánh đủ 2 ca (HRM tự cộng): không có phiếu thông ca');
ok(it(2).filter((i) => i.loai === 'tc').map((i) => `${i.branch}:${i.tien}`).join() === 'LL:20000,ĐK:20000,LHP:20000', '12c. 3 chi nhánh: mỗi ca 20.000đ');
ok(P.choDuyet === 1, '13. đếm dòng chưa duyệt');
ok(P.tong === 13 && P.daXong === 1, `14. tổng việc HRM (bỏ x2 ca tiền mặt, bỏ người trả tiền mặt) — ${P.tong}/${P.daXong}`);
ok(P.dem.x2 === 3 && P.dem.tru === 2 && P.dem.phat === 1 && P.dem.am === 2 && P.dem.tc === 5, `15. đếm theo loại ${JSON.stringify(P.dem)}`);
ok(P.hrm.map((p) => p.code).join() === 'NV01,NV02,NV03,NV04', '16. xếp theo mã nhân viên');
{ // 17b. anh Tiến 11/12: người trả tiền mặt cả tháng theo ca (HRM không có ca nào) / người trả lương tiền mặt — không phụ cấp thông ca, không vào file HRM
  const tc2 = [tc(6, '2026-11-14', [81, 'HS', 'Sáng', '06:45', '12:30', 5.75], [82, 'LL', 'Chiều', '12:30', '17:30', 5]),
    tc(5, '2026-11-14', [83, 'HS', 'Sáng', '06:45', '12:30', 5.75], [84, 'LL', 'Chiều', '12:30', '17:30', 5]),
    tc(7, '2026-11-14', [85, 'HS', 'Sáng', '06:45', '12:30', 5.75], [86, 'LL', 'Chiều', '12:30', '17:30', 5])];
  const Dt = { rows: [R(5, 'NV05', { pay_cash: true }), R(6, 'NV06', { hours: 74.25, tm_hours: 74.25, tm_ca: 14, am: [{ report_id: 81, date: '2026-11-14', shift: 'Sáng', branch: 'HS', item: 'Tiền mặt', tien: 10000 }] }),
    R(7, 'NV07', { hours: 40, tm_hours: 10, tm_ca: 2 })], covers: [] };
  const Pt = phieuHrm(Dt, { thong_ca: tc2 }), g = (c) => Pt.hrm.concat(Pt.tm).find((p) => p.code === c);
  ok(!Pt.hrm.concat(Pt.tm).some((p) => p.items.some((i) => i.loai === 'tc' && ['NV05', 'NV06'].includes(p.code))), '17b. người trả tiền mặt (cả tháng theo ca / lương tiền mặt): không có phiếu thông ca');
  ok(g('NV06')?.tienMat && Pt.tm.includes(g('NV06')) && !Pt.hrm.includes(g('NV06')), '17c. trả tiền mặt cả tháng theo ca: để riêng như người trả lương tiền mặt, không vào file HRM');
  ok(g('NV07') && !g('NV07').tienMat && g('NV07').items.filter((i) => i.loai === 'tc').length === 2, '17d. trả tiền mặt MỘT PHẦN (còn giờ qua HRM): vẫn tính thông ca qua HRM'); }
const E = phieuHrm({ rows: [], covers: [] }, null);
ok(E.hrm.length === 0 && E.tong === 0, '17. tháng trống / máy chủ chưa có tệp 296: không lỗi');


// ---------- file nhập HRM
const LUONG = { 'Lương theo ca': [['Ngày', 'Thứ trong tuần', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Lương cơ bản', 'Loại hợp đồng', 'Mức lương tính công'],
    ['03/11/2026', 'T3', 'Hrm Một', '001', 'Bán thời gian', 20000, 'Chính thức', 20000], ['04/11/2026', 'T4', 'Hrm Một', '001', 'Bán thời gian', 20000, 'Chính thức', 20000], ['05/11/2026', 'T5', 'Hrm Một', '001', 'Bán thời gian', 22000, 'Chính thức', 22000],
    ['03/11/2026', 'T3', 'Hrm Bốn', 'NV04', 'Bán thời gian', 24000, 'Chính thức', '24.000']],
  'Lương tổng hợp theo chu kỳ': [[null, null, 'Lương tổng hợp'], [], ['Kỳ lương', 'STT', 'Mã nhân viên', 'Nhân viên', 'Lương cơ bản'], ['11', 1, '002', 'Hrm Hai', 12500000], ['11', 2, '003', 'Hrm Ba', 21000]],
  'Phiếu cộng tiền, trừ tiền': [['Mã nhân viên', 'Nhân viên', 'Loại phiếu', 'Tên phiếu', 'Loại', 'Phạm vi', 'Ngày áp dụng', 'Giá trị', 'Ghi chú'], ['003', 'Hrm Ba', 'Phiếu trừ tiền', 'Phiếu phạt', 'Tiền', 'Milano coffee LHP', '03/11/2026', 150000, 'đã nhập']] };
const L = docLuongHrm(LUONG);
ok(maGon('002') === '2' && maGon('NV04') === 'NV04' && maGon('0') === '0', '18. mã gọn: bỏ số 0 đầu');
ok(luongGio(L, 'NV01', '2026-11-03') === null && luongGio(L, '', '2026-11-03') === null, '18b. mã không khớp thì không có lương giờ (NV01 ≠ 001)');
const D2 = { ...D, rows: D.rows.map((x) => ({ ...x, code: { 1: '1', 2: '2', 3: '3', 4: 'NV04', 5: '5' }[x.employee_id] })) };
const P2 = phieuHrm(D2, X);
ok(luongGio(L, '1', '2026-11-05') === 22000 && luongGio(L, '1', '2026-11-20') === 20000 && luongGio(L, '2', '2026-11-03') === null && luongGio(L, '3', '2026-11-03') === 21000 && luongGio(L, 'nv04', '2026-11-03') === 24000 && luongGio(L, '9', '2026-11-03') === null,
  '19. lương giờ: đúng ngày → mức hay dùng; lương tháng → không tính; chữ "24.000" đọc được');
const M = docMauHrm([['Mã NV', 'Email NV', 'Họ tên NV'], ['001', 'mot@thu.vn', 'Mẫu Một'], ['003', 'ba@thu.vn', 'Mẫu Ba']]);
const dgF = (FF, loai, cs, ma) => (FF.files.find((x) => x.loai === loai && x.cs === cs)?.rows || []).slice(1).filter((x) => x[0] === ma);
const F = fileHrm(P2, L, M), f = (loai, cs) => F.files.find((x) => x.loai === loai && x.cs === cs), dg = (loai, cs, ma) => (f(loai, cs)?.rows || []).slice(1).filter((x) => x[0] === ma);
ok(f('cong', 'ĐK')?.ten === 'Phieu-cong-tien--Milano Coffee Đông Khê.xlsx' && f('cong', 'ĐK').sheet === 'Phiếu cộng tiền' && f('cong', 'ĐK').rows[0].join('|') === 'Mã NV|Email NV|Họ tên NV|Cộng tiền cho|Ngày cộng|Kỳ lương từ ngày|Kỳ lương đến ngày|Loại giá trị|Giá trị|Ghi chú', '20. file cộng theo chi nhánh, đúng tên trang và hàng tiêu đề của HRM');
ok(f('tru', 'LL')?.rows[0][3] === 'Trừ tiền cho' && f('tru', 'LL').rows[0][4] === 'Ngày trừ' && f('tru', 'LL').sheet === 'Phiếu trừ tiền' && f('tru', 'LL').ten === 'Phieu-tru-tien--LeLa Cafe.xlsx', '20b. file trừ: tiêu đề Trừ tiền cho / Ngày trừ');
{ const x = dg('cong', 'ĐK', '001')[0]; ok(x && x[1] === 'mot@thu.vn' && x[2] === 'Mẫu Một' && x[3] === 'Ngày cụ thể' && x[4] === '03/11/2026' && x[7] === 'Cộng tiền' && x[8] === 120000 && /x2 6 giờ ca Sáng 03\/11 — làm hộ Người NV02 \(nhờ QL tìm\)/.test(x[9]), `21. x2 = 6 giờ × 20.000 = 120.000, mã + email như HRM (${JSON.stringify(x)})`); }
{ const x = dg('tru', 'ĐK', '002')[0]; ok(x && x[8] === 120000 && x[7] === 'Trừ tiền' && /trừ bằng x2 6 giờ của Người NV01/.test(x[9]), `22. người nghỉ trừ đúng bằng tiền x2 của người thay (${JSON.stringify(x)})`); }
{ const x = dg('cong', 'ĐK', '001')[0]; ok(x && x[5] === '01/11/2026' && x[6] === '30/11/2026' && F.files.every((ff) => ff.rows.slice(1).every((r) => r[5] === '01/' + r[4].slice(3) && r[6] === '30/' + r[4].slice(3))), `21k. kỳ lương = 01 → 30 của tháng phiếu, mọi dòng (${JSON.stringify(x)})`); }
{ const D = docMauHrm([['STT', 'Mã', 'Nhân viên', 'Email', 'Số điện thoại'], [1, '001', 'Ds Một', 'mot@ds.vn', '09'], [2, '003', 'Ds Ba', '', '09']]), x = dgF(fileHrm(P2, L, D), 'cong', 'ĐK', '001')[0];
  ok(D['1']?.email === 'mot@ds.vn' && D['3']?.email === '' && x?.[1] === 'mot@ds.vn' && x?.[2] === 'Ds Một', `21d. file Danh sách nhân viên HRM (cột Mã · Email · Nhân viên) điền email vào phiếu (${JSON.stringify(x)})`); }
ok(dg('cong', 'LL', '001')[0]?.[8] === 132000 && dg('cong', 'LL', '001')[0][4] === '05/11/2026', '23. x2 ngày 05/11 dùng mức lương của đúng ngày đó (22.000)');
ok(dg('tru', 'LL', 'NV04').some((x) => x[8] === 200000 && /Phạt bỏ ca Sáng 05\/11/.test(x[9])), '24. phạt bỏ ca 200.000đ vào file trừ của chi nhánh LL');
ok(dg('tru', 'HS', '003').map((x) => x[8]).join() === '50000,20000' && dg('tru', 'HS', '003')[0][1] === 'ba@thu.vn', '25. trừ âm tiền: mỗi khoản một dòng');
ok(F.bo.daCo === 1 && !dg('tru', 'LHP', '003').length, '26. dấu "đã làm" cũ không còn bỏ phiếu; phiếu HRM đã có y hệt thì không xuất');
{ const tat = P2.hrm.flatMap((p) => p.items.filter((i) => !i.tm)), dy = new Set([dyK('x2:11'), dyK('tru:12'), 'tru:13', 'x2:13']), Fd = fileHrm(P2, L, M, dy), so = Fd.files.reduce((a, x) => a + x.so, 0);
  ok(so === 1 && dgF(Fd, 'cong', 'ĐK', '001')[0]?.[8] === 120000 && Fd.bo.daCo === 1 && Fd.bo.chuaTich === tat.length - 2,
    `26b. anh Tiến 10/12: chỉ phiếu đã tích đồng ý (khoá d…) vào file; khoá cũ không tính là đồng ý; còn lại đếm "chưa tích" (${so} · ${JSON.stringify(Fd.bo)})`);
  const Fm = fileHrm(P2, L, M, dy, null, new Set(['x2:11', 'x2:13'])), som = Fm.files.reduce((a, x) => a + x.so, 0);
  ok(som === 0 && Fm.bo.may === 2 && Fm.bo.daCo === 1 && Fm.bo.chuaTich === tat.length - 3 && fileHrm(P2, L, M, dy).bo.may === 0,
    `26c. phần 3 (16/12): phiếu tuần đã Chốt tuần do máy lập (may) không vào file dù đã tích, đếm riêng "máy lập"; không truyền may thì như cũ (${som} · ${JSON.stringify(Fm.bo)})`);
  const { T, hrmLe } = phieuTrangThai(P2, L, M);
  ok(T.get('tru:12')?.trang === 'co' && T.get('x2:11')?.trang === 'chua' && T.get('x2:11').tien === 120000 && T.get('x2:11').laCong && !T.get('tru:11').laCong && hrmLe.length === 0,
    '26c. trạng thái từng phiếu: HRM đã có → co; chưa có → chua kèm số tiền; phiếu HRM khớp hết thì không còn phiếu lẻ');
  const Lx = docLuongHrm({ ...LUONG, 'Phiếu cộng tiền, trừ tiền': [...LUONG['Phiếu cộng tiền, trừ tiền'], ['001', 'Hrm Một', 'Phiếu trừ tiền', 'Phiếu phạt', 'Tiền', 'Milano coffee LHP', '07/11/2026', 50000, 'đi trễ nhiều lần']] });
  const le = phieuTrangThai(P2, Lx, M).hrmLe;
  ok(le.length === 1 && le[0].ma === '1' && le[0].ten === 'Phiếu phạt' && le[0].ghi === 'đi trễ nhiều lần' && le[0].nv === 'Hrm Một' && le[0].loai === 'Phiếu trừ tiền' && le[0].tru && le[0].tien === 50000,
    `26d. phiếu trên HRM mà web không có: đủ tên phiếu, ghi chú, tên nhân viên (${JSON.stringify(le[0])})`);
  const tu = new Set(['phat:13']), Tt = phieuTrangThai(P2, L, M, tu).T, Ft = fileHrm(P2, L, M, new Set([dyK('phat:13')]), tu);
  ok(Tt.get('phat:13')?.trang === 'co' && /tự phạt/.test(Tt.get('phat:13').vi) && !Ft.files.some((x) => x.rows.slice(1).some((d) => /Phạt bỏ/.test(d[9]))) && Ft.bo.daCo >= 1,
    '26e. HRM đã tự phạt quên chấm công: phiếu phạt web coi như HRM đã có, dù có tích cũng không vào file (khỏi phạt hai lần)'); }
ok(dg('cong', 'LHP', 'NV04').some((x) => x[8] === 144000) && dg('cong', 'LL', 'NV04').some((x) => x[8] === 12500) && dg('cong', 'ĐK', 'NV04').some((x) => x[8] === 12500 && /Phụ cấp thông ca 10\/11 \(LL ca Sáng/.test(x[9])), '27. x2 ma chay 6 × 24.000; thông ca 12.500đ ở từng chi nhánh');
ok(dg('cong', 'LL', '002').concat(dg('cong', 'ĐK', '002'), dg('cong', 'LHP', '002')).map((x) => x[8]).join() === '20000,20000,20000' && dg('cong', 'LL', '002')[0][2] === 'Hrm Hai', '28. người lương tháng vẫn có phiếu thông ca 20.000đ × 3, mã + tên như HRM ghi');
ok(F.thieu.length === 0, `29. đủ lương giờ thì không còn dòng thiếu tiền (${F.thieu.map((x) => x.k + ' ' + x.vi)})`);
const F0 = fileHrm(P2, null);
ok(F0.thieu.filter((x) => x.loai === 'x2').length === 3 && F0.thieu.some((x) => x.k === 'tru:11' && /chưa đưa file/.test(x.vi)) && !F0.files.some((x) => x.rows.slice(1).some((d) => /x2 \d/.test(d[9]) && d[7] === 'Cộng tiền')) && F0.files.find((x) => x.loai === 'tru' && x.cs === 'LL'), '30. chưa đưa file lương: phiếu x2 / trừ bằng x2 nằm ở danh sách thiếu, phiếu có sẵn tiền vẫn xuất');
ok(F0.files.find((x) => x.loai === 'cong' && x.cs === 'LL').rows[1][0] === '2' || F0.files.find((x) => x.loai === 'cong' && x.cs === 'LL').rows.slice(1).every((d) => d[1] === ''), '30b. không có file HRM: dùng mã + tên trên web, email trống');
const P3 = phieuHrm({ ...D2, covers: D2.covers.map((c) => (c.id === 12 ? { ...c } : c)) }, { ...X, xong: [] });
const L3 = docLuongHrm({ ...LUONG, 'Phiếu cộng tiền, trừ tiền': [LUONG['Phiếu cộng tiền, trừ tiền'][0], ['003', 'Hrm Ba', 'Phiếu trừ tiền', 'Phiếu phạt', 'Tiền', 'Milano coffee LHP', '03/11/2026', 150000, ''], ['001', 'Hrm Một', 'Phiếu cộng tiền', 'Khác', 'Tiền', 'ĐK', '03/11/2026', '120.000', '']] });
const F3 = fileHrm(P3, L3, M);
ok(F3.bo.daCo === 2 && !F3.files.some((x) => x.rows.slice(1).some((d) => (d[0] === '003' && d[8] === 150000) || (d[0] === '001' && d[8] === 120000))), `31. phiếu HRM đã có y hệt (mã, ngày, tiền, cộng / trừ) thì không xuất trùng (${F3.bo.daCo})`);
let loi = ''; try { docLuongHrm({ 'Trang lạ': [['a', 'b']] }); } catch (e) { loi = e.message; }
ok(/Báo cáo lương/.test(loi), '32. file lạ: báo không phải file Báo cáo lương');
loi = ''; try { docMauHrm([['Tên', 'Tuổi']]); } catch (e) { loi = e.message; } ok(/file mẫu/.test(loi), '33. file mẫu lạ: báo rõ');

// mã không có trên HRM (thử việc, đã nghỉ, khác mã): không đưa vào file — HRM không nhận, để anh tự xử lý
const L4 = docLuongHrm({ 'Lương theo ca': LUONG['Lương theo ca'].filter((x) => x[3] !== 'NV04') });
const F4 = fileHrm(P2, L4, M);
ok(!F4.files.some((x) => x.rows.slice(1).some((d) => d[0] === 'NV04')) && F4.thieu.some((x) => x.k === 'phat:13' && /không có mã NV04 trong file HRM/.test(x.vi)) && F4.thieu.filter((x) => x.code === 'NV04').length === 4,
  `34. mã không có trong file HRM: mọi phiếu của người đó sang danh sách tự lập (${F4.thieu.filter((x) => x.code === 'NV04').map((x) => x.k)})`);
ok(fileHrm(P2, L4, { NV04: { ma: 'NV04', email: 'bon@thu.vn', ten: 'Mẫu Bốn' } }).files.some((x) => x.rows.slice(1).some((d) => d[0] === 'NV04' && d[8] === 200000)), '34b. mã có trong file mẫu HRM thì vẫn xuất phiếu có sẵn tiền');
// HRM đã có một trong hai phiếu thông ca cùng ngày, cùng tiền (khác chi nhánh): chỉ bỏ đúng phiếu đó
const L5 = docLuongHrm({ ...LUONG, 'Phiếu cộng tiền, trừ tiền': [LUONG['Phiếu cộng tiền, trừ tiền'][0], ['NV04', 'Hrm Bốn', 'Phiếu cộng tiền', 'Phiếu thưởng', 'Tiền', 'milano coffee đông khê', '10/11/2026', 12500, '']] });
const F5 = fileHrm(P2, L5, M);
ok(F5.bo.daCo === 1 && !dgF(F5, 'cong', 'ĐK', 'NV04').some((x) => x[8] === 12500) && dgF(F5, 'cong', 'LL', 'NV04').some((x) => x[8] === 12500), `35. HRM đã có phiếu thông ca của ĐK: bỏ ĐK, vẫn xuất LL (${F5.bo.daCo})`);
// hai khoản trừ âm tiền giống hệt nhau, HRM mới có một: còn xuất một
const D6 = { ...D2, rows: D2.rows.map((x) => (x.employee_id === 3 ? { ...x, am: [{ report_id: 70, date: '2026-11-20', shift: 'Tối', branch: 'HS', item: 'Tiền mặt', tien: 50000 }, { report_id: 71, date: '2026-11-20', shift: 'Tối', branch: 'HS', item: 'Tiền mặt', tien: 50000 }] } : x)) };
const L6 = docLuongHrm({ ...LUONG, 'Phiếu cộng tiền, trừ tiền': [LUONG['Phiếu cộng tiền, trừ tiền'][0], ['003', 'Hrm Ba', 'Phiếu trừ tiền', 'Phiếu trừ tiền khác', 'Tiền', 'Milano Coffee Hồ Sen', '20/11/2026', 50000, '']] });
const F6 = fileHrm(phieuHrm(D6, X), L6, M);
ok(F6.bo.daCo === 1 && dgF(F6, 'tru', 'HS', '003').filter((x) => x[8] === 50000).length === 1, `36. hai phiếu giống hệt, HRM mới có một: còn xuất đúng một (${F6.bo.daCo})`);
{ const Lg = docLuongHrm({ 'Lương theo ca': [[...LUONG['Lương theo ca'][0], 'Chi nhánh', 'Ca làm việc', 'Phạt Không hoàn thành giao việc'], [...LUONG['Lương theo ca'][1], 'Milano coffee LHP', 'Ca Sáng', 100000], [...LUONG['Lương theo ca'][2], 'Milano coffee LHP', 'Ca Sáng', 0]] });
  ok(Lg.phatGv?.length === 1 && Lg.phatGv[0].tien === 100000 && Lg.phatGv[0].d === '2026-11-03' && Lg.phatGv[0].ma === '1' && Lg.phatGv[0].tenCa === 'Ca Sáng' && Lg.docPhieu === 2 && L.phatGv === null,
    `37b. đọc phạt "Không hoàn thành giao việc" từng ca có tiền; file không có cột này thì phatGv = null (${JSON.stringify(Lg.phatGv)})`); }
ok(L.thang.join() === '2026-11' && docLuongHrm({ 'Lương tổng hợp theo chu kỳ': LUONG['Lương tổng hợp theo chu kỳ'] }).thang.length === 0, '37. file lương cho biết tháng của nó (để web báo khi chọn nhầm tháng)');
ok(F.files.every((x) => x.rows.slice(1).every((d) => d.length === 10 && typeof d[8] === 'number' && Number.isInteger(d[8]) && /^\d\d\/\d\d\/\d{4}$/.test(d[4]) && typeof d[0] === 'string')), '38. mọi dòng: 10 cột, mã là chữ, ngày DD/MM/YYYY, tiền là số nguyên');
// ---------- khoản cộng / trừ NHẬP TAY (tệp 299, anh Tiến 09/12: "thêm 1 khoản trừ tiền nhanh vào trang này, ví dụ … có tiền mở cửa sớm cho lhp")
{ const KT = [{ id: 7, e: 1, d: '2026-11-04', cs: 'LHP', cong: true, tien: 30000, ly_do: 'Mở cửa sớm', by: 'Chủ', at: '2026-12-09 14:00:00' }, { id: 8, e: 3, d: '2026-11-06', cs: 'ĐK', cong: false, tien: 50000, ly_do: 'Làm vỡ cốc', by: 'Chủ', at: '' },
    { id: 9, e: 3, d: '2026-11-03', cs: 'LHP', cong: false, tien: 150000, ly_do: 'Trùng phiếu HRM đã có', by: '', at: '' }];
  const Pk = phieuHrm(D2, { ...X, khoan: KT, xong: [...(X.xong || []), 'kt:8'] }), tat = Pk.hrm.concat(Pk.tm).flatMap((p) => p.items.map((i) => ({ ...i, e: p.employee_id }))), a = tat.find((i) => i.k === 'kt:7'), b = tat.find((i) => i.k === 'kt:8');
  ok(a && a.loai === 'tay_c' && a.e === 1 && a.date === '2026-11-04' && a.branch === 'LHP' && a.tien === 30000 && /Cộng 30\.000đ/.test(a.text) && /Mở cửa sớm/.test(a.text) && a.xong === false
    && b && b.loai === 'tay_t' && b.e === 3 && /Trừ 50\.000đ/.test(b.text) && b.xong === true && Pk.dem.tay === 3 && Pk.tong === P2.tong + 3 && phieuHrm(D2, X).dem.tay === 0,
    `39. khoản nhập tay thành phiếu của đúng người: cộng / trừ, ngày, cơ sở, tiền, lý do; tích "đã làm" được; không có khoản nào thì như cũ (${a?.text} · ${b?.text} · ${Pk.dem.tay})`);
  const Fk = fileHrm(Pk, L, M), c1 = dgF(Fk, 'cong', 'LHP', '001').find((r) => r[9] === 'Mở cửa sớm');
  ok(c1 && c1[8] === 30000 && c1[4] === '04/11/2026' && c1[7] === 'Cộng tiền' && c1[1] === 'mot@thu.vn', `40. khoản cộng nhập tay vào file phiếu CỘNG của đúng chi nhánh, ghi chú = lý do (${JSON.stringify(c1)})`);
  ok(dgF(Fk, 'tru', 'ĐK', '003').some((r) => r[9] === 'Làm vỡ cốc') && !dgF(fileHrm(Pk, L, M, new Set([dyK('kt:7')])), 'tru', 'ĐK', '003').some((r) => r[9] === 'Làm vỡ cốc'), '41. khoản chưa tích đồng ý thì không vào file (dấu "đã làm" cũ không tính)');
  const Lk = docLuongHrm({ ...LUONG, 'Phiếu cộng tiền, trừ tiền': [...LUONG['Phiếu cộng tiền, trừ tiền'], LUONG['Phiếu cộng tiền, trừ tiền'][1]] }), Fk2 = fileHrm(Pk, Lk, M);   // HRM có 2 phiếu 150.000đ: một cho tru:12, một cho khoản 9
  ok(!dgF(Fk2, 'tru', 'LHP', '003').some((r) => r[9] === 'Trùng phiếu HRM đã có') && Fk2.bo.daCo === fileHrm(P2, Lk, M).bo.daCo + 1 && dgF(Fk, 'tru', 'LHP', '003').length === 1, `42. khoản nhập tay mà HRM đã có phiếu y hệt (mã, ngày, tiền, chi nhánh) thì không làm trùng; một phiếu HRM chỉ khớp một phiếu web (${Fk2.bo.daCo})`); }

// ---------- 16/12 chi tiết HRM từng ca (anh Tiến: "hiện được đầy đủ thông tin như hrm chính" — không cần lương cơ bản, không cần wifi)
{ const dau = ['Ngày', 'Nhân viên', 'Mã nhân viên', 'Loại nhân viên', 'Lương cơ bản', 'Mức lương tính công', 'Chi nhánh', 'Ca làm việc', 'Loại ca', 'Thời gian ca làm việc',
    'Giờ check-in thực tế', 'Giờ check-out thực tế', 'Số giờ làm việc quy đổi', 'Số giờ đi muộn', 'Số giờ về sớm', 'Lương', 'Phạt Đi muộn', 'Phạt Về sớm', 'Phạt Quên checkin',
    'Phạt Quên checkout', 'Phạt Không hoàn thành giao việc', 'Phụ cấp ca', 'Thực nhận', 'WiFi checkin', 'WiFi checkout', 'Ghi chú', 'Trạng thái', 'Nguồn',
    'Người sửa', 'Ngày sửa', 'Người bổ sung', 'Ngày bổ sung', 'Giờ check-in chỉnh sửa', 'Giờ check-out chỉnh sửa', 'Lý do chỉnh sửa'];
  const d1 = ['03/11/2026', 'Người Một', '001', 'Bán thời gian', '20000', '20000', 'Milano coffee LHP', 'Ca Sáng', 'Ca thường', '06:45 - 12:30', '07:01', '12:30', '5,48', '0:16:00', '0:00:00',
    '109600', '10000', '0', '0', '0', '0', '0', '99600', 'Wifi Quán - 00:11:22', 'Wifi Quán - 00:11:22', null, null, 'Nhân viên tự chấm công', null, null, null, null, null, null, null];
  const d2 = ['04/11/2026', 'Người Một', '001', 'Bán thời gian', '20000', '20000', 'Milano Coffee Đông Khê', 'Ca tối', 'Ca phát sinh', '17:30 - 23:00', '17:30', '21:55', '4,42', '0:00:00', '1:05:00',
    '88400', '0', '15000', '0', '20000', '50000', '10000', '13400', null, null, 'quên bấm ra\nđã báo', null, 'Quản lý bổ sung chấm công - Nhân viên quên checkout', 'Quản Lý Ba', '05/11/2026', 'Quản Lý Ba', '05/11/2026', '17:30', '21:55', 'quên bấm ra\nđã báo'];
  const L5 = docLuongHrm({ 'Lương theo ca': [dau, d1, d2] }), [a, b] = L5.ca;
  ok(a?.ct && a.ct.muon === 16 && !('som' in a.ct) && a.ct.pMuon === 10000 && !('pSom' in a.ct) && !('pGv' in a.ct) && a.ct.nguon === 'Nhân viên tự chấm công' && !('suaBoi' in a.ct) && !('lyDo' in a.ct),
    `43. chi tiết ca: đi muộn 16 phút, phạt đi muộn, tự chấm công; khoản rỗng / 0 không ghi (${JSON.stringify(a?.ct)})`);
  ok(b?.ct && b.ct.som === 65 && b.ct.pSom === 15000 && b.ct.pGv === 50000 && b.ct.suaBoi === 'Quản Lý Ba' && b.ct.suaNgay === '05/11/2026' && b.ct.bsBoi === 'Quản Lý Ba' && b.ct.bsNgay === '05/11/2026'
    && b.ct.vaoSua === '17:30' && b.ct.raSua === '21:55' && b.ct.lyDo === 'quên bấm ra\nđã báo' && b.ct.ghiChu === 'quên bấm ra\nđã báo' && /quên checkout/.test(b.ct.nguon) && b.ps && b.tg === '17:30 - 23:00' && b.qo === 20000 && b.thuc === 13400,
    `44. chi tiết ca đã sửa: về sớm 1 giờ 5 phút, các khoản phạt, người sửa / bổ sung, giờ sửa, lý do, ghi chú (${JSON.stringify(b?.ct)})`);
  const s = JSON.stringify(L5.ca);
  ok(!/wifi|Wifi Quán|00:11:22/i.test(s) && !/coBan|luongCoBan/.test(s), `45. không giữ wifi chấm công, không giữ lương cơ bản (${s.slice(0, 120)})`);
  const MOI = ['Số giờ đi muộn', 'Số giờ về sớm', 'WiFi checkin', 'WiFi checkout', 'Ghi chú', 'Trạng thái', 'Nguồn', 'Người sửa', 'Ngày sửa', 'Người bổ sung', 'Ngày bổ sung', 'Giờ check-in chỉnh sửa', 'Giờ check-out chỉnh sửa', 'Lý do chỉnh sửa'];
  const giu = dau.map((t, i) => (MOI.includes(t) ? -1 : i)).filter((i) => i >= 0), cu = docLuongHrm({ 'Lương theo ca': [dau, d1, d2].map((r) => giu.map((i) => r[i])) });
  ok(cu.ca.length === 2 && cu.ca.every((x) => !('ct' in x)) && cu.ca[1].qo === 20000, `46. file không có cột chi tiết (kiểu file cũ) → dòng ca không có ct, số cũ vẫn đọc (${JSON.stringify(cu.ca[0])})`);
}

console.log(hong.length ? `HỎNG ${hong.length}/${n}:\n- ${hong.join('\n- ')}` : `ĐẠT ${n}/${n}`);
if (hong.length) process.exit(1);
