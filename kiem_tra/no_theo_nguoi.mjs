// Bài thử tab Nợ của Sổ thu chi (anh Tiến 03/12): cho nợ + thu nợ gộp theo người (TM + CK), kèm còn nợ hiện tại.
// Chạy: jsc -m kiem_tra/no_theo_nguoi.mjs   (hoặc node kiem_tra/no_theo_nguoi.mjs)
import './_dem_jsc.js';   // jsc không có console / process
import { noTheoNguoi, tongThuChi } from '../docs/js/so_thu_chi_tinh.js';
let n = 0;
const ok = (c, m) => { if (!c) throw new Error('KIỂM TRA THẤT BẠI: ' + m); n++; };
const it = (o) => ({ col: 'no', pm: 'tm', date: '2026-12-02', ca_id: 5, ...o });
const items = [
  it({ id: 'dn:1', book: 'chi', amount: 300000, who: 'Kho tổng', pm: 'ck' }),
  it({ id: 'm:5:a', book: 'chi', amount: 200000, who: 'Khách A' }),
  it({ id: 'dc:2', book: 'thu', amount: 200000, who: 'khách a ', date: '2026-12-03', pm: 'ck' }),   // khác hoa / thường, dư khoảng trắng → cùng người
  it({ id: 'dn:9', book: 'chi', amount: 999000, who: 'Khách A', void: true }),   // phiếu đã xoá: không cộng
  it({ id: 'lp:4', book: 'thu', amount: 50000, who: null, title: 'Trả nợ vay: Người nhà B', ca_id: null }),
  it({ id: 'l:3', book: 'chi', amount: 400000, who: null, title: 'Trả hộ Kho tổng', ca_id: null }),
  it({ id: 'fn:5:tm', book: 'thu', amount: 70000, who: null, title: 'Khách trả nợ theo Fabi (chưa gắn khoản nợ)', src: 'fabi_no' }),
  it({ id: 'e:1', book: 'chi', col: 'chi', amount: 123000, who: null }),   // không phải nợ: bỏ
];
const open = [
  { id: 'd:1', who: 'Kho tổng', left: 300000, date: '2026-12-02', no_remind: true },
  { id: 'd:7', who: 'Khách C', left: 150000, date: '2026-11-20', no_remind: false },   // nợ cũ, tháng này không có khoản nào
];
const R = noTheoNguoi(items, open);
const g = (w) => R.list.find((x) => x.who.toLowerCase() === w.toLowerCase());
ok(R.list.length === 5, 'số người: Kho tổng, Khách A, Người nhà B, Khách C, chưa gắn người — có ' + R.list.map((x) => x.who).join(','));
ok(g('Kho tổng').cho === 700000 && g('Kho tổng').tra === 0 && g('Kho tổng').con === 300000 && g('Kho tổng').no_remind, 'Kho tổng gộp phiếu CK + trả hộ cũ');
ok(g('Khách A').cho === 200000 && g('Khách A').tra === 200000 && g('Khách A').con === 0 && g('Khách A').ks.length === 2, 'Khách A cho nợ TM, trả CK, không cộng phiếu xoá');
ok(g('Khách A').ks[0].kind === 'cho' && g('Khách A').ks[1].kind === 'tra', 'từng khoản xếp theo ngày, có loại cho / trả');
ok(g('Người nhà B').tra === 50000, 'tên lấy từ "Trả nợ vay: …"');
ok(g('Khách C').cho === 0 && g('Khách C').con === 150000 && g('Khách C').debts.length === 1, 'nợ cũ vẫn hiện, còn nợ lấy từ danh sách còn nợ');
const un = R.list[R.list.length - 1];
ok(un.none && un.tra === 70000, 'khoản chưa gắn người xếp cuối');
ok(R.list[0].who === 'Kho tổng' && R.list[1].who === 'Khách C', 'người còn nợ nhiều xếp trước');
ok(R.cho === 900000 && R.tra === 320000 && R.con === 450000, 'tổng cả tháng: cho ' + R.cho + ' trả ' + R.tra + ' còn ' + R.con);
ok(noTheoNguoi([], []).list.length === 0 && noTheoNguoi(undefined, undefined).cho === 0, 'tháng trống');
// Tổng thu / Tổng chi gộp TM + CK: không tính Luân chuyển (tiền mặt ↔ tài khoản là chuyển trong quỹ), không tính phiếu đã xoá, chi không gồm chuyển về Quỹ ngoài
const T = tongThuChi([
  { book: 'thu', pm: 'tm', col: 'dt', amount: 1000 }, { book: 'thu', pm: 'ck', col: 'dt', amount: 2000 },
  { book: 'thu', pm: 'ck', col: 'lc', amount: 500 }, { book: 'chi', pm: 'tm', col: 'lc', amount: 500 },
  { book: 'chi', pm: 'tm', col: 'chi', amount: 300 }, { book: 'chi', pm: 'ck', col: 'no', amount: 100 },
  { book: 'chi', pm: 'tm', col: 'chi', amount: 50, to_qn: true }, { book: 'thu', pm: 'tm', col: 'khac', amount: 9999, void: true },
]);
ok(T.thu === 3000 && T.chi === 400 && T.lc === 500, 'tổng thu ' + T.thu + ' chi ' + T.chi + ' luân chuyển ' + T.lc);
console.log('ĐẠT ' + n + ' mục');
