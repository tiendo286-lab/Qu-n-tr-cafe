// node kiem_tra/chot_thang_sua_het.mjs — tệp 281: nút trên từng dòng + khung ④ Nợ · Thu nợ · Luân chuyển (docs/js/chot_thang_tinh.js)
import './_dem_jsc.js';   // jsc không có console / process
import { nutDong, noLc, caThemDuoc } from '../docs/js/chot_thang_tinh.js';
let ok = 0, bad = 0; const dat = (t, c, x) => { if (c) ok++; else { bad++; console.log('  HỎNG', t, JSON.stringify(x)); } };
const J = (a) => JSON.stringify(a);
dat('khoản chi: Sửa · Thành nợ · Luân chuyển · Xoá', J(nutDong({ amount: -5000 })) === J(['sua', 'no', 'lc', 'xoa']), nutDong({ amount: -5000 }));
dat('khoản thu: không có Thành nợ, có Thu nợ (tệp 291)', J(nutDong({ amount: 5000 })) === J(['sua', 'thu_no', 'lc', 'xoa']), nutDong({ amount: 5000 }));
dat('khoản tự động: không nút', J(nutDong({ amount: -5000, auto: 'muon' })) === '[]');
dat('chỉ xem (đã Chốt tiền / tháng đã chốt): không nút', J(nutDong({ amount: -5000 }, { ro: true })) === '[]');
dat('ca chờ đối soát: chỉ Mở ca', J(nutDong({ amount: -5000 }, { cho: true })) === J(['mo_ca']));
const it = (id, book, pm, col, amount, o = {}) => ({ id, book, pm, col, amount, date: '2026-11-10', ...o });
const STC = { items: [
  it('dn:5', 'chi', 'ck', 'no', 50000, { ca_id: 534, title: 'Nợ CK – Kho tổng' }), it('dn:6', 'chi', 'tm', 'no', 7000, { title: 'Nợ TM: Bàn 5' }),
  it('dc:7', 'thu', 'tm', 'no', 30000, { ca_id: 520 }), it('dc:8:2', 'thu', 'ck', 'no', 9000),
  it('m:534:ab#1', 'chi', 'tm', 'lc', 100000, { ca_id: 534 }), it('m:534:cd#1', 'thu', 'ck', 'lc', 100000, { ca_id: 534 }),
  it('t:3:chi', 'chi', 'tm', 'lc', 2500000), it('t:3:thu', 'thu', 'ck', 'lc', 2500000),
  it('w:4', 'chi', 'ck', 'lc', 1000), it('e:1', 'chi', 'tm', 'chi', 1), it('dn:9', 'chi', 'tm', 'no', 1, { void: true }),
], cas: [{ id: 3, date: '2026-11-02', shift: 'Tối', done: true }, { id: 1, date: '2026-11-02', shift: 'Sáng', done: true }, { id: 2, date: '2026-11-02', shift: 'Chiều', done: false }, { id: 4, date: '2026-11-01', shift: 'Tối', done: true }],
  ca_cho: [3] };
const R = noLc(STC); const by = Object.fromEntries(R.map((r) => [r.id, r]));
dat('đủ dòng (bỏ khoản chi, dòng gạch, vế thu của luân chuyển)', R.length === 7, R.map((r) => r.id));
dat('nợ trong ca', by['dn:5'].loai === 'no_ca' && by['dn:5'].ref === 5 && by['dn:5'].ca_id === 534, by['dn:5']);
dat('nợ ngoài ca', by['dn:6'].loai === 'no_ngoai' && by['dn:6'].ref === 6, by['dn:6']);
dat('thu nợ trong ca / ngoài ca (id nợ)', by['dc:7'].loai === 'thu_ca' && by['dc:7'].ref === 7 && by['dc:8:2'].loai === 'thu_ngoai' && by['dc:8:2'].ref === 8, [by['dc:7'], by['dc:8:2']]);
dat('luân chuyển trong ca: một dòng, mkey giữ dấu', by['m:534:ab#1'].loai === 'lc_ca' && by['m:534:ab#1'].ref === 'ab#1' && !by['m:534:cd#1'], by['m:534:ab#1']);
dat('luân chuyển quỹ ngoài ca: một dòng', by['t:3:chi'].loai === 'lc_ngoai' && by['t:3:chi'].ref === 3 && !by['t:3:thu'], by['t:3:chi']);
dat('phiếu rút: chỉ xem', by['w:4'].loai === 'khac', by['w:4']);
dat('ca thêm được: đã Hoàn thành, không chờ, theo ngày + ca', J(caThemDuoc(STC).map((c) => c.id)) === J([4, 1]), caThemDuoc(STC));
dat('không có dữ liệu', noLc(null).length === 0 && caThemDuoc(null).length === 0);
console.log(bad ? `HỎNG ${bad} / ${ok + bad}` : `đạt ${ok}/${ok}`); if (bad) process.exit(1);
