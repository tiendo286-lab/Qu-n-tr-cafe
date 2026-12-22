// Bài thử luật lý do huỷ món ở Kiểm soát (tệp 327) phía web — cùng bộ câu với ý C1 của kiem_tra/giao_hang_dot2_327_ban_sao.sql (máy chủ app__hh_ly_do_ro).
// Chạy: jsc -m kiem_tra/hang_ly_do.mjs
import { lyDoRo } from '../docs/js/hang_ly_do.js';
let n = 0; const loi = [];
for (const x of ['', '.', 'đã giao', 'ok ok', '. . .', '  a  b  ']) { n += 1; if (lyDoRo(x)) loi.push(`ý ${n}: [${x}] phải bị chặn`); }
for (const x of ['kho đã giao', 'nhân viên đếm nhầm', 'kho báo hết hàng', 'a, b, c']) { n += 1; if (!lyDoRo(x)) loi.push(`ý ${n}: [${x}] phải được nhận`); }
n += 1; if (lyDoRo(null) || lyDoRo(undefined)) loi.push(`ý ${n}: lý do trống (null) phải bị chặn`);
if (loi.length) { print('HỎNG ' + loi.length + '/' + n + '\n' + loi.join('\n')); throw new Error('hỏng'); }
print('ĐẠT ' + n + '/' + n);
