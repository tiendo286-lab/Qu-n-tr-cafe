// Bài thử hàm thuần docs/js/x2_khoan_tinh.js (nút "Thêm khoản cộng x2" cho người chuyển quán làm hộ — anh Tiến chốt 23/12/2026).
// Mã, tên, số tiền đều giả. Chạy: node kiem_tra/x2_khoan_tinh.mjs
import './_dem_jsc.js';   // jsc không có console / process
import { x2kCo, x2kLyDo, x2kTinh, X2K_DAU } from '../docs/js/x2_khoan_tinh.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const J = (x) => JSON.stringify(x);
const eq = (a, b, m) => ok(J(a) === J(b), `${m} — được ${J(a)}, mong ${J(b)}`);

// file Báo cáo lương HRM giả: mã 7 có lương giờ ngày 19/12; mã 8 chỉ có mức lương chung; mã 9 lương lạ (≥ 1 triệu → bỏ)
const L = { nv: { 7: { ngay: { '2026-12-19': 24000 }, luong: { 24000: 3 } }, 8: { ngay: {}, luong: { 22000: 5, 20000: 1 } }, 9: { ngay: { '2026-12-19': 5000000 }, luong: {} } } };

eq(x2kTinh(L, '7', '2026-12-19', '5'), { lg: 24000, gio: 5, tien: 120000 }, 'giờ × lương giờ của ngày');
eq(x2kTinh(L, '007', '2026-12-19', 5.5), { lg: 24000, gio: 5.5, tien: 132000 }, 'mã có số 0 đầu vẫn khớp, giờ lẻ');
eq(x2kTinh(L, '7', '2026-12-19', '5,25'), { lg: 24000, gio: 5.25, tien: 126000 }, 'giờ gõ dấu phẩy');
eq(x2kTinh(L, '8', '2026-12-19', 4).tien, 88000, 'không có lương ngày → mức lương dùng nhiều nhất');
eq(x2kTinh(L, '9', '2026-12-19', 4).tien, null, 'lương giờ lạ → để trống, tự gõ');
eq(x2kTinh(L, '99', '2026-12-19', 4).tien, null, 'không có người trong file → để trống');
eq(x2kTinh(null, '7', '2026-12-19', 4), { lg: null, gio: 4, tien: null }, 'chưa có file lương → để trống');
eq(x2kTinh(L, '7', '2026-12-19', '').tien, null, 'không có giờ → để trống');
eq(x2kTinh(L, '7', '2026-12-19', 0).tien, null, 'giờ 0 → để trống');

eq(x2kLyDo({ thay: 'Người A', ca: 'Tối', ngay: '2026-12-19', cs: 'LHP', gio: 5, lg: 24000 }), 'Cộng x2 làm hộ Người A ca Tối 19/12 ở LHP (5 giờ × 24.000đ)', 'nội dung đủ');
eq(x2kLyDo({ thay: 'Người A', ca: 'Tối', ngay: '2026-12-19', cs: 'LHP', gio: 5.5, lg: null }), 'Cộng x2 làm hộ Người A ca Tối 19/12 ở LHP', 'không có lương giờ → bỏ phần cách tính');
eq(x2kLyDo({ thay: '', ca: 'Sáng', ngay: '2026-12-02', cs: 'HS', gio: 5.75, lg: 25000 }), 'Cộng x2 làm hộ ca Sáng 02/12 ở HS (5,75 giờ × 25.000đ)', 'không có tên người nghỉ');
ok(x2kLyDo({ thay: 'x'.repeat(300), ca: 'Tối', ngay: '2026-12-19', cs: 'LHP' }).length === 200, 'nội dung tối đa 200 ký tự');
ok(x2kLyDo({ thay: 'A', ngay: '2026-12-19' }).startsWith(X2K_DAU), 'nội dung bắt đầu bằng dấu nhận ra');

const KT = [{ id: 1, e: 7, d: '2026-12-19', cong: true, tien: 120000, ly_do: 'Cộng x2 làm hộ Người A ca Tối 19/12 ở LHP' },
  { id: 2, e: 7, d: '2026-12-19', cong: true, tien: 50000, ly_do: 'Phụ cấp' },
  { id: 3, e: 7, d: '2026-12-19', cong: false, tien: 120000, ly_do: 'Cộng x2 làm hộ (trừ nhầm)' },
  { id: 4, e: 8, d: '2026-12-19', cong: true, tien: 90000, ly_do: 'Cộng x2 làm hộ Người B' },
  { id: 5, e: 7, d: '2026-12-20', cong: true, tien: 90000, ly_do: 'Cộng x2 làm hộ Người B' }];
eq(x2kCo(KT, '7', '2026-12-19').map((k) => k.id), [1], 'chỉ nhận khoản cộng x2 của đúng người, đúng ngày');
eq(x2kCo(null, 7, '2026-12-19'), [], 'chưa đọc được danh sách → rỗng');

if (hong.length) { console.log(`HỎNG ${hong.length}/${n}:\n- ${hong.join('\n- ')}`); process.exit(1); }
console.log(`ĐẠT ${n}/${n} bài thử x2_khoan_tinh`);
