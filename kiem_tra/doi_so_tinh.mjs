// Thử phần tính thuần của khung "Kế toán đổi số" (tệp 280): node kiem_tra/doi_so_tinh.mjs
import './_dem_jsc.js';   // jsc không có console / process
import { doiSoChia, doiSoDong, doiSoViec, thangVn } from '../docs/js/doi_so_tinh.js';
let n = 0; const bad = []; const ok = (c, m) => { n++; if (!c) bad.push(m); };
const cu = { lech_tm: 0, lech_ck: 1000, quy_tm: 1021000, quy_ck: 951000, nh: 951000, dt: 1972000, tm_fabi: 1021000, ck_fabi: 951000, no: 0 };
ok(doiSoDong(cu, cu).length === 0, 'không đổi → không dòng');
const d = doiSoDong(cu, { ...cu, quy_tm: 1071000, tm_fabi: 1071000 });
ok(d.length === 2 && d[0].k === 'quy_tm' && d[0].tien && d[1].k === 'tm_fabi' && !d[1].tien, 'thứ tự: tiền của ca trước, số Fabi sau');
ok(doiSoDong({ ...cu, nh: null }, cu)[0].cu === null, 'trống → null');
ok(doiSoDong({ ...cu, nh: '951000' }, cu).length === 0, 'chuỗi số = số');
ok(doiSoDong(null, null).length === 0, 'thiếu số cũ / mới');
const c = doiSoChia([{ id: 1, xong_at: 'x' }, { id: 2, xong_at: null }]);
ok(c.cho.length === 1 && c.cho[0].id === 2 && c.xong.length === 1, 'chia chờ / lịch sử');
ok(doiSoChia(null).cho.length === 0, 'danh sách rỗng');
ok(doiSoViec({}).length === 3 && doiSoViec({ bo_chot_tien: true, thang_bo: '2026-11' }).length === 4 && /11\/2026/.test(doiSoViec({ bo_chot_tien: true, thang_bo: '2026-11' })[3]), 'việc cần làm');
ok(thangVn('2026-12') === '12/2026' && thangVn(null) === '', 'tháng');
console.log(bad.length ? `HỎNG ${bad.length}/${n}: ${bad.join(' | ')}` : `ĐẠT ${n}/${n}`);
if (bad.length) process.exit(1);
