// Bài thử luật lý do huỷ món ở Kiểm soát (tệp 330) phía web — cùng bộ câu với ý C1 của kiem_tra/giao_hang_dot2_330_ban_sao.sql (máy chủ app__hh_ly_do_ro).
// Chạy: jsc -m kiem_tra/hang_ly_do.mjs
import { lyDoRo, lyDoChuan } from '../docs/js/hang_ly_do.js';
let n = 0; const loi = [];
for (const x of ['', '.', 'đã giao', 'ok ok', '. . .', '  a  b  ']) { n += 1; if (lyDoRo(x)) loi.push(`ý ${n}: [${x}] phải bị chặn`); }
for (const x of ['kho đã giao', 'nhân viên đếm nhầm', 'kho báo hết hàng', 'a, b, c']) { n += 1; if (!lyDoRo(x)) loi.push(`ý ${n}: [${x}] phải được nhận`); }
n += 1; if (lyDoRo(null) || lyDoRo(undefined)) loi.push(`ý ${n}: lý do trống (null) phải bị chặn`);
// 22/12: dán chữ có khoảng trắng lạ (dấu cách không ngắt NBSP, tab, xuống dòng) — web gửi đi phải là dấu cách thường,
// vì máy chủ chỉ tách chữ ở dấu cách thường (trước đây web cho qua, máy chủ báo lỗi)
const chuan = [['kho\u00a0đã\u00a0trừ', 'kho đã trừ'], ['  kho\tđã\n trừ  ', 'kho đã trừ'], ['\u00a0kho  —  đã trừ\u00a0', 'kho — đã trừ'], ['', ''], [null, '']];
for (const [vao, ra] of chuan) { n += 1; const r = lyDoChuan(vao); if (r !== ra) loi.push(`ý ${n}: lyDoChuan([${vao}]) = [${r}], phải là [${ra}]`); }
for (const x of ['kho\u00a0đã\u00a0trừ', 'kho — đã trừ']) { n += 1; if (!lyDoRo(lyDoChuan(x))) loi.push(`ý ${n}: [${x}] sau khi chuẩn hoá phải được nhận`); }
n += 1; if (/[^\x20-\x7e\u00c0-\u1ef9—]/u.test(lyDoChuan('kho\u00a0đã\u2003trừ\u3000hàng'))) loi.push(`ý ${n}: còn khoảng trắng lạ sau chuẩn hoá`);
if (loi.length) { print('HỎNG ' + loi.length + '/' + n + '\n' + loi.join('\n')); throw new Error('hỏng'); }
print('ĐẠT ' + n + '/' + n);
