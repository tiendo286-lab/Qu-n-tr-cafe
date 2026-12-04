// Bài thử phép tính của tab "Chờ Chủ duyệt" (29/11/2026). Chạy: jsc -m kiem_tra/cho_duyet_tinh.mjs
import { GROUPS, afterAction, firstN, linkOf, total, visibleGroups } from '../docs/js/cho_duyet_tinh.js';
let n = 0;
const ok = (c, m) => { if (!c) throw new Error('KIỂM TRA THẤT BẠI: ' + m); n++; };
const it = (id) => ({ id, branch: 'LHP', date: '2026-11-20', shift: 'Sáng', text: 'việc ' + id, by: 'QL', amount: null, link: '#/x' });

ok(GROUPS.map((g) => g.id).join() === 'nghi,phat,fabi,qc,rut,treo,ghep,kn', 'đủ 8 loại, đúng thứ tự');
ok(GROUPS.filter((g) => g.bulk).map((g) => g.id).join() === 'phat', 'chỉ phạt được tích nhiều');
ok(GROUPS.filter((g) => g.viewOnly).map((g) => g.id).join() === 'treo,kn', 'tiền chờ về và khiếu nại chỉ có Xem');
ok(GROUPS.find((g) => g.id === 'rut').yes === 'Đã nhận' && !GROUPS.find((g) => g.id === 'rut').no, 'tiền rút: chỉ nút Đã nhận');
ok(GROUPS.find((g) => g.id === 'phat').yes === 'Phạt' && GROUPS.find((g) => g.id === 'phat').no === 'Bỏ qua', 'chữ nút phạt');
ok(GROUPS.filter((g) => g.needReason).map((g) => g.id).join() === 'phat,fabi', 'từ chối có hỏi lý do: phạt (Bỏ qua) và số sửa Fabi');

const chu = { role: 'chu', counts: { nghi: 40, phat: 5, fabi: 4, qc: 2, rut: 0, treo: 0, ghep: 0, kn: 0 },
  items: { phat: [1, 2, 3, 4, 5].map(it), fabi: [11, 12, 13, 14].map(it), qc: [21, 22].map(it), rut: [], treo: [], ghep: [], kn: [] } };
const qlt = { role: 'ql_tong', counts: { nghi: 40, ghep: 1, kn: 0 }, items: { ghep: [it(31)], kn: [] } };

let v = visibleGroups(chu);
ok(v.length === 8 && v[0].id === 'nghi' && v[0].count === 40 && v[0].items.length === 0, 'Chủ thấy 8 nhóm, nghỉ không có danh sách riêng');
ok(v.find((g) => g.id === 'phat').items.length === 5 && v.find((g) => g.id === 'rut').count === 0, 'nhóm mang đúng danh sách và số đếm');
v = visibleGroups(qlt);
ok(v.map((g) => g.id).join() === 'nghi,ghep,kn', 'Quản lý tổng chỉ 3 nhóm, đúng thứ tự');
ok(visibleGroups(null).length === 0 && visibleGroups({}).length === 0, 'không có dữ liệu → không nhóm nào');

ok(total(chu) === 51 && total(qlt) === 41 && total(null) === 0, 'tổng số việc');

ok(firstN(chu.items.phat).length === 3 && firstN(chu.items.phat, 3, true).length === 5 && firstN(null).length === 0, 'hiện trước 3 dòng, mở hết thì đủ');

let d = afterAction(chu, 'phat', [2, 4]);
ok(d.items.phat.map((x) => x.id).join() === '1,3,5' && d.counts.phat === 3, 'gỡ 2 trong 5 → còn 3, số giảm 2');
ok(chu.items.phat.length === 5 && chu.counts.phat === 5, 'không sửa dữ liệu gốc');
d = afterAction(chu, 'phat', [99]);
ok(d.items.phat.length === 5 && d.counts.phat === 5, 'gỡ id không có → không đổi');
d = afterAction({ ...chu, counts: { ...chu.counts, qc: 1 } }, 'qc', [21, 22]);
ok(d.counts.qc === 0 && d.items.qc.length === 0, 'số đếm không âm');
d = afterAction(chu, 'nghi', [], 3);
ok(d.counts.nghi === 37, 'nghỉ x2: giảm theo số ca vừa duyệt');
ok(total(afterAction(chu, 'fabi', [11])) === 50, 'tổng giảm theo');

// 30/11: nút Xem mở đúng tháng của việc (trang Quá hạn & phạt, Chênh lệch tiền mặc định mở tháng hiện tại)
const L = (g, date, link) => linkOf(g, { ...it(1), date, link });
ok(L('phat', '2026-10-31', '#/cong-viec/qua-han') === '#/cong-viec/qua-han?thang=2026-10', 'phạt: kèm tháng của hạn');
ok(L('qc', '2026-11-03', '#/quan-ly/chenh-lech') === '#/quan-ly/chenh-lech?thang=2026-11&st=chu', 'quán chịu: kèm tháng của ca (+ lọc Chờ Chủ duyệt)');
ok(L('ghep', '2026-11-03', '#/quan-ly/chenh-lech') === '#/quan-ly/chenh-lech?thang=2026-11&st=chu', 'ghép ca: kèm tháng của ca thiếu');
ok(L('fabi', '2026-11-03', '#/ca/doi-soat?id=5') === '#/ca/doi-soat?id=5', 'số sửa: mở thẳng ca, giữ nguyên');
ok(L('treo', '2026-11-03', '#/quan-ly/so-thu-chi?cn=1&thang=2026-11') === '#/quan-ly/so-thu-chi?cn=1&thang=2026-11', 'chờ tiền về: đã có tháng, giữ nguyên');
ok(L('phat', '2026-11-03', '#/cong-viec/qua-han?thang=2026-09') === '#/cong-viec/qua-han?thang=2026-09', 'máy chủ đã kèm tháng thì không thêm lần nữa');
ok(L('qc', '2026-11-03', '#/quan-ly/chenh-lech?cn=2') === '#/quan-ly/chenh-lech?cn=2&thang=2026-11&st=chu', 'đã có tham số khác thì nối bằng &');
// 04/12: Chênh lệch tiền nay là khung ở tab Tổng của Sổ thu chi (một quán) — nút Xem kèm cơ sở của việc
const C = { LHP: 1, 'ĐK': 2 };
ok(linkOf('qc', { ...it(1), date: '2026-11-03', link: '#/quan-ly/chenh-lech' }, C) === '#/quan-ly/chenh-lech?thang=2026-11&cn=1&st=chu', 'quán chịu: kèm tháng, cơ sở của ca, mở sẵn lọc Chờ Chủ duyệt');
ok(linkOf('ghep', { ...it(1), branch: 'ĐK', date: '2026-11-03', link: '#/quan-ly/chenh-lech' }, C) === '#/quan-ly/chenh-lech?thang=2026-11&cn=2&st=chu', 'ghép ca: kèm cơ sở + lọc Chờ Chủ duyệt');
ok(linkOf('qc', { ...it(1), date: '2026-11-03', link: '#/quan-ly/chenh-lech?cn=2' }, C) === '#/quan-ly/chenh-lech?cn=2&thang=2026-11&st=chu', 'đã có cơ sở thì giữ');
ok(linkOf('qc', { ...it(1), branch: 'XX', date: '2026-11-03', link: '#/quan-ly/chenh-lech' }, C) === '#/quan-ly/chenh-lech?thang=2026-11&st=chu', 'cơ sở lạ thì không thêm cơ sở');
ok(linkOf('fabi', { ...it(1), date: '2026-11-03', link: '#/ca/doi-soat?id=5' }, C) === '#/ca/doi-soat?id=5', 'đường khác không thêm cơ sở');
ok(L('phat', null, '#/cong-viec/qua-han') === '#/cong-viec/qua-han' && L('phat', 'abc', '#/cong-viec/qua-han') === '#/cong-viec/qua-han', 'không có ngày thì để nguyên');

print('ĐẠT ' + n + ' ý — cho_duyet_tinh');
