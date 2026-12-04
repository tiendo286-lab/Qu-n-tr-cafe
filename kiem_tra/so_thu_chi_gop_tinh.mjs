// Bài thử hàm thuần của Sổ thu chi gộp 3 tab (anh Tiến 04/12/2026): lọc Nợ của ai / Chênh lệch, nhóm người nợ, lớp màu theo loại.
// Chạy: jsc -m kiem_tra/so_thu_chi_gop_tinh.mjs
import { filterItems, noGroupOf, kindCls, parseLoc, locStr, todoItems } from '../docs/js/so_thu_chi_tinh.js';
let n = 0;
const ok = (c, m) => { if (!c) throw new Error('KIỂM TRA THẤT BẠI: ' + m); n++; };
const people = [{ name: 'Kho Tổng', grp: 'kho' }, { name: 'Anh Dũng', grp: 'khac' }, { name: 'Bàn 5', grp: 'khach' }];
const it = (o) => ({ void: false, book: 'chi', col: 'no', amount: 1000, title: '', ...o });
const F = (o) => ({ ...parseLoc(''), ...o });
ok(noGroupOf(it({ who: 'anh dũng ' }), people).g === 'khac', 'nhóm theo tên, bỏ hoa / khoảng trắng');
ok(noGroupOf(it({ who: 'Khách lạ' }), people).g === 'khach', 'không có trong danh sách → khách');
ok(noGroupOf(it({ title: 'Trả hộ Kho tổng 01/11' }), people).g === 'kho', 'Trả hộ Kho tổng → kho');
const xs = [it({ who: 'Anh Dũng' }), it({ who: 'Bàn 5' }), it({ col: 'chi', who: 'Anh Dũng' }), it({ col: 'lech', status: 'Chờ xử lý' }), it({ col: 'lech', status: 'Đã trừ lương' })];
ok(filterItems(xs, F({ no: 'g:khac' }), { people }).length === 1, 'lọc nhóm chỉ lấy cột no');
ok(filterItems(xs, F({ no: 'g:khach' }), { people }).length === 1, 'lọc nhóm khách');
ok(filterItems(xs, F({ no: 'p:anh dũng' }), { people }).length === 1, 'lọc theo tên');
ok(filterItems(xs, F({ cl: 'con' }), { people }).length === 1 && filterItems(xs, F({ cl: 'xong' }), { people }).length === 1, 'lọc chênh lệch còn / xong');
ok(filterItems(xs, F({ no: 'g:khac', q: 'zzz' }), { people }).length === 0, 'lọc chồng = giao điều kiện');
ok(filterItems(xs, F({}), { people }).length === 5, 'không lọc → đủ');
ok(parseLoc(locStr(F({ no: 'p:Anh Dũng', cl: 'con' }))).no === 'p:Anh Dũng', 'no / cl đi qua đường dẫn');
ok(kindCls('thu', 'no') === 'k-tra' && kindCls('chi', 'no') === 'k-cho' && kindCls('thu', 'dt') === 'k-thu' && kindCls('thu', 'khac') === 'k-thu' && kindCls('chi', 'chi') === 'k-chi' && kindCls('chi', 'lc') === 'k-lc' && kindCls('chi', 'lech') === 'k-lech', 'lớp màu theo sổ + cột');
// Việc cần làm: khoản chi chưa chọn mục — trong ca (nút Chọn mục › / Mở ca ›) và ngoài ca (chọn ngay ở Sổ chi) đều là mục cat, giữ ca_id
const TD = todoItems({ cas: [{ id: 7, date: '2026-11-17', shift: 'Tối', recon_money_done: true, done: { by: 'x' } }],
  items: [it({ id: 'a', col: 'chi', ca_id: 7, date: '2026-11-17', title: 'Gas' }), it({ id: 'b', col: 'chi', ca_id: null, date: '2026-11-18', title: 'Điện' }), it({ id: 'c', col: 'chi', ca_id: 7, cat: 'Nguyên liệu' })] });
const cats = TD.filter((t) => t.kind === 'cat');
ok(cats.length === 2 && TD.length === 2, `hai khoản chưa chọn mục → hai mục cat (${TD.length})`);
ok(cats.find((t) => t.ref.id === 'a')?.ref.ca_id === 7 && cats.find((t) => t.ref.id === 'b')?.ref.ca_id == null, 'mục cat giữ ca_id (trong ca 7 / ngoài ca null)');
print(`so_thu_chi_gop_tinh: ${n} ý đạt`);
