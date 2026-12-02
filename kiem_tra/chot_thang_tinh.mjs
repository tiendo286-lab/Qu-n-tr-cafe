// node kiem_tra/chot_thang_tinh.mjs — phần tính của trang Chốt tháng (docs/js/chot_thang_tinh.js)
import { phepTinh, hangMuc, goiLech, phanTramChu, phanTram } from '../docs/js/chot_thang_tinh.js';
let ok = 0, bad = 0; const dat = (t, c, x) => { if (c) ok++; else { bad++; console.log('  HỎNG', t, JSON.stringify(x)); } };
const it = (id, book, pm, col, amount, o = {}) => ({ id, book, pm, col, amount, src: 'x', ...o });
const stc = { opening: { tm: 0, ck: 8000 }, items: [
  it('f:1:tm', 'thu', 'tm', 'dt', 300000), it('f:1:ck', 'thu', 'ck', 'dt', 200000),
  it('m:1:a', 'chi', 'tm', 'chi', 40000), it('e:1', 'chi', 'ck', 'chi', 30000),
  it('dn:1', 'chi', 'tm', 'no', 600000, { who: 'Anh Lớn' }), it('dn:2', 'chi', 'ck', 'no', 100000, { who: 'anh lớn ' }), it('dc:1', 'thu', 'tm', 'no', 50000, { who: 'Anh Lớn' }),
  it('dn:3', 'chi', 'tm', 'no', 20000, { who: 'Bàn 5' }), it('dc:3', 'thu', 'tm', 'no', 30000, { who: 'Bàn 9' }), it('dn:9', 'chi', 'tm', 'no', 7000),
  it('g:1:tm', 'chi', 'tm', 'lech', 5000), it('m:2:k', 'thu', 'ck', 'khac', 9000),
  it('t:1:chi', 'chi', 'tm', 'lc', 10000), it('t:1:thu', 'thu', 'ck', 'lc', 10000),
  it('w:5', 'chi', 'tm', 'lc', 100000, { to_qn: true }), it('w:6', 'chi', 'tm', 'lc', 150000, { to_qn: true }),
  it('lt:2026-11:tm', 'chi', 'tm', 'lc', 12345, { src: 'lech_thang' }), it('e:9', 'chi', 'tm', 'chi', 999999, { void: true }),
] };
// tiền mặt: 300 − 40 − 600 + 50 − 20 + 30 − 7 − 5 − 10 = −302.000 ; tài khoản: 8 + 200 − 30 − 100 + 9 + 10 = 97.000
const rut = { tm: { book: -302000 - 100000, slip: { id: 6, amount: 150000 } }, ck: { book: 97000, slip: null } };
const P = phepTinh(stc, rut);
dat('phải rút từng loại tiền', P.phai.tm === -302000 && P.phai.ck === 97000 && P.phai.total === -205000, P.phai);
dat('tổng các dòng = phải rút', P.rows.reduce((s, r) => s + r.total, 0) === P.phai.total, P.rows.map((r) => [r.k, r.total]));
dat('gộp cùng một người dù viết hoa / thừa dấu cách', P.rows.filter((r) => r.k === 'no').length === 1 && P.rows.find((r) => r.k === 'no').total === -650000, P.rows);
dat('nợ lẻ gộp một dòng, đếm người', (() => { const r = P.rows.find((x) => x.k === 'no_le'); return r && r.total === 3000 && r.people.length === 3 && r.name === 'Nợ lẻ khác (3 người)'; })(), P.rows.find((x) => x.k === 'no_le'));
dat('luân chuyển tổng 0 thì ẩn dòng nhưng vẫn tính từng loại tiền', !P.rows.some((r) => r.k === 'lc'), P.rows.map((r) => r.k));
dat('rút giữa tháng / cuối tháng', P.giua.tm === 100000 && P.cuoi.tm === 150000 && P.cuoi.ck === null && P.thuc.total === 250000, [P.giua, P.cuoi, P.thuc]);
dat('lệch chỉ có ở loại đã nhập', P.lech.tm === -552000 && P.lech.ck === null && !P.du, P.lech);
dat('tự kiểm khớp số theo sổ máy chủ', P.khop === true, P);
dat('số máy chủ khác thì báo không khớp', phepTinh(stc, { ...rut, ck: { book: 1, slip: null } }).khop === false);
dat('không có dòng nào vẫn chạy', phepTinh({ items: [], opening: {} }, null).phai.total === 0);
dat('chữ phần trăm', phanTramChu(phanTram(138050320, 360559000)) === '38,3%' && phanTramChu(null) === '—' && phanTramChu(phanTram(0, 5)) === '0,0%');

const D = { totals: { revenue: 1000000, chi: 500000, thu: 20000, profit: 520000, chi_kho: 150000 },
  categories: [{ id: 11, kind: 'chi', name: 'Nguyên liệu (kho tổng)', active: 1, sort_order: 0 }, { id: 2, kind: 'chi', name: 'Lương', active: 1, sort_order: 2 }, { id: 3, kind: 'chi', name: 'Mặt bằng', active: 1, sort_order: 3 },
    { id: 7, kind: 'chi', name: 'Cũ', active: 0, sort_order: 9 }, { id: 9, kind: 'thu', name: 'Thu khác', active: 1, sort_order: 1 }],
  by_cat: [{ kind: 'chi', category_id: 11, amount: 250000 }, { kind: 'chi', category_id: 2, amount: 200000 }, { kind: 'chi', category_id: null, amount: 50000 }, { kind: 'thu', category_id: 9, amount: 20000 }],
  moves: [{ report_id: 1, mkey: 'a', amount: -100000, category_id: 11, excluded: false }, { report_id: 1, mkey: 'b', amount: -50000, category_id: null, excluded: false },
    { report_id: 1, mkey: 'c', amount: -9000, category_id: null, excluded: true }, { report_id: 1, mkey: 'd', amount: 20000, category_id: 9, excluded: false }],
  entries: [{ id: 5, kind: 'chi', category_id: 2, amount: 200000 }], ext: [], kho: [{ id: 1, doc_no: 'X1', total: 150000 }] };
const H = hangMuc(D); const ten = H.chi.map((r) => r.id);
dat('tách hàng kho tổng giao và khoản quán trả nhà cung cấp', H.chi.find((r) => r.id === 'kho').amount === 150000 && H.chi.find((r) => r.traNcc).amount === 100000, H.chi);
dat('xếp theo số tiền, mục chưa ghi nằm cuối', JSON.stringify(ten) === JSON.stringify([2, 'kho', 11, 0, 3]), ten);
dat('mục ngừng dùng không có khoản thì ẩn', !ten.includes(7));
dat('phần trăm trên doanh thu', H.chi[0].pct === 20 && H.chi.find((r) => r.id === 3).pct === 0);
dat('khoản của từng mục', H.chi.find((r) => r.id === 11).items.moves.length === 1 && H.chi.find((r) => r.id === 0).items.moves.length === 1 && H.chi.find((r) => r.id === 2).n === 1 && H.chi.find((r) => r.id === 'kho').n === 1);
dat('mục còn thiếu, thu khác, không tính', JSON.stringify(H.thieu) === '["Mặt bằng"]' && H.thu.length === 1 && H.thu[0].items.moves.length === 1 && H.khong.length === 1, [H.thieu, H.thu]);

let G = goiLech({ tm: 50000, ck: -30000 }, { tm: { cach: 'ql', people: [{ employee_id: 3, amount: 30000 }, { employee_id: 4, amount: 0 }], reason: 'a' }, ck: { reason: 'b' } });
dat('gói lệch: quản lý chịu một phần, thừa', !G.loi.length && JSON.stringify(G.lech) === JSON.stringify([{ method: 'tien_mat', quan_chiu: 20000, reason: 'a', people: [{ employee_id: 3, amount: 30000 }] }, { method: 'chuyen_khoan', quan_chiu: -30000, reason: 'b', people: [] }]), G);
G = goiLech({ tm: 50000, ck: 0 }, { tm: { cach: 'quan', reason: ' ' } }); dat('thiếu lý do thì báo', G.loi.length === 1 && G.lech.length === 1 && G.lech[0].quan_chiu === 50000, G);
G = goiLech({ tm: 50000, ck: null }, { tm: { cach: 'ql', people: [{ employee_id: 3, amount: 60000 }], reason: 'x' } }); dat('quản lý chịu quá số thiếu thì báo', G.loi.length === 1, G);
G = goiLech({ tm: 50000 }, { tm: { cach: 'ql', people: [], reason: 'x' } }); dat('chọn quản lý chịu mà không gõ ai thì báo', G.loi.length === 1, G);
dat('khớp thì gói rỗng', goiLech({ tm: 0, ck: 0 }, {}).lech.length === 0);
console.log(`${ok} ĐẠT, ${bad} HỎNG`); process.exit(bad ? 1 : 0);
