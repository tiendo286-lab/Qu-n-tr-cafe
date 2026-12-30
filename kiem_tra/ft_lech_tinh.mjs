// Chữ danh sách "Ca FULL TIME còn lệch" (tệp 368, anh Tiến 30/12/2026). Chạy: jsc -m kiem_tra/ft_lech_tinh.mjs
import { ftLechDong, ftLechCua, phanChu, gioChu, tienChu, LOAI } from '../docs/js/ft_lech_tinh.js';
let n = 0, h = 0; const ok = (c, m) => { n++; if (!c) { h++; print('HỎNG: ' + m); } };
const khac = { date: '2026-12-27', branch: 'Q1', code: 'T1', name: 'Thử A', ft: 'FULL TIME CA TỐI', loai: ['khac_ly_do'],
  parts: [{ report_id: 861, shift: 'Chiều', nghi: true, lam: false, reason: 'bo_ca', fine: 200000, deduct_hours: 0 },
          { report_id: 867, shift: 'Tối', nghi: true, lam: false, reason: 'nho_ql', fine: 0, deduct_hours: 5.5 }] };
const d1 = ftLechDong(khac);
ok(d1.tieuDe === 'Hai phần khác lý do', 'K1 tiêu đề khác lý do: ' + d1.tieuDe);
ok(d1.chiTiet === 'Chiều: nghỉ — Bỏ ca, phạt 200.000đ · Tối: nghỉ — Nhờ QL tìm, trừ 5,5 giờ', 'K2 chi tiết: ' + d1.chiTiet);
ok(/Duyệt lại — phần kia tự theo/.test(d1.cach), 'K3 cách sửa khác lý do');
ok(d1.ngay === '27/12' && d1.ai === 'T1 – Thử A' && d1.quan === 'Q1', 'K4 ngày / người / quán');
ok(d1.buoi.length === 2 && d1.buoi[0].key === '2026-12-27|Chiều' && d1.buoi[1].key === '2026-12-27|Tối' && d1.buoi[1].report_id === 867, 'K5 hai buổi để mở');
const mt = ftLechDong({ date: '2026-12-28', loai: ['mau_thuan'], parts: [{ report_id: 874, shift: 'Chiều', nghi: false, lam: true, gio: '15:00–23:00' },
  { report_id: 877, shift: 'Tối', nghi: true, lam: false, reason: 'ma_chay', fine: 0, deduct_hours: 0 }] });
ok(mt.tieuDe === LOAI.mau_thuan && mt.chiTiet === 'Chiều: làm 15:00–23:00 · Tối: nghỉ — QL cho nghỉ, không trừ' && /Sửa nhân sự/.test(mt.cach), 'M1 mâu thuẫn: ' + mt.chiTiet);
const gl = ftLechDong({ date: '2026-12-21', loai: ['gio_lech'], tinh: 8, du: 2.75, parts: [{ report_id: 789, shift: 'Chiều', nghi: false, lam: true, gio: '15:00–23:00' },
  { report_id: 795, shift: 'Tối', nghi: false, lam: true, gio: '15:00–20:15' }] });
ok(gl.chiTiet === 'Chiều: làm 15:00–23:00 · Tối: làm 15:00–20:15 · web đang tính 8 giờ (dư 2,75 giờ so với phiếu)' && /Sửa giờ/.test(gl.cach), 'G1 lệch giờ: ' + gl.chiTiet);
const ph = ftLechDong({ date: '2026-12-19', loai: ['phat_hai'], parts: [{ report_id: 1, shift: 'Chiều', nghi: true, reason: 'bo_ca', fine: 200000 }, { report_id: 2, shift: 'Tối', nghi: true, reason: 'bo_ca', fine: 200000 }] });
ok(ph.tieuDe === 'Bỏ ca bị phạt hai lần' && ph.chiTiet === 'Chiều: nghỉ — Bỏ ca, phạt 200.000đ · Tối: nghỉ — Bỏ ca, phạt 200.000đ', 'P1 phạt hai lần: ' + ph.chiTiet);
ok(ftLechDong({ loai: ['khac_ly_do', 'phat_hai'], parts: [] }).tieuDe === 'Hai phần khác lý do · Bỏ ca bị phạt hai lần', 'P2 hai loại cùng lúc');
ok(phanChu({ shift: 'Tối', nghi: true, reason: 'bo_ca', fine: 0 }) === 'Tối: nghỉ — Bỏ ca, không phạt thêm', 'C1 bỏ ca phần không mang phạt');
ok(phanChu({ shift: 'Tối', nghi: true, reason: 'bo_ca', fine: 0, nh_chon: 'tru' }) === 'Tối: nghỉ — Nghỉ hẳn, Chủ đã chọn trừ cả ca', 'C2 nghỉ hẳn đã chọn');
ok(phanChu({ shift: 'Tối', nghi: true }) === 'Tối: nghỉ, chưa chọn lý do', 'C3 chưa chọn lý do');
ok(phanChu({ shift: 'Chiều', nghi: false, lam: false }) === 'Chiều: không có trong phiếu', 'C4 không có tên');
ok(gioChu(5.5) === '5,5' && gioChu(8) === '8' && gioChu('2.75') === '2,75' && gioChu(null) === '0', 'C5 giờ');
ok(tienChu(200000) === '200.000đ' && tienChu(0) === '0đ' && tienChu(1200000) === '1.200.000đ', 'C6 tiền');
ok(ftLechCua([khac], 867, undefined) === null && ftLechCua([{ ...khac, employee_id: 5 }], 867, 5)?.date === '2026-12-27' && ftLechCua([{ ...khac, employee_id: 5 }], 999, 5) === null
  && ftLechCua(null, 1, 1) === null && ftLechCua([{ ...khac, employee_id: '5' }], '861', 5) !== null, 'F1 tìm dòng theo phiếu + người');
ok(ftLechDong(null).tieuDe === 'Ca FULL TIME ghi lệch' && ftLechDong({}).chiTiet === '', 'F2 dữ liệu rỗng không lỗi');
print(h ? `HỎNG ${h}/${n}` : `ĐẠT ${n}/${n}`);
