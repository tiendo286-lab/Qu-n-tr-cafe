// node kiem_tra/chot_thang_tinh.mjs — phần tính của trang Chốt tháng (docs/js/chot_thang_tinh.js)
import './_dem_jsc.js';   // jsc không có console / process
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
// tệp 343 (rà soát 23/12, anh Tiến duyệt): dòng đổi tiền mặt ↔ tài khoản cộng = 0 vẫn HIỆN, để cộng từng cột ra đúng dòng "= Phải rút về"
dat('luân chuyển tổng 0 vẫn hiện dòng (một cột khác 0)', (() => { const r = P.rows.find((x) => x.k === 'lc'); return !!r && r.total === 0 && r.tm !== 0 && r.tm === -r.ck; })(), P.rows.map((r) => [r.k, r.tm, r.ck]));
dat('cộng từng cột các dòng = phải rút của cột', P.rows.reduce((s, r) => s + r.tm, 0) === P.phai.tm && P.rows.reduce((s, r) => s + r.ck, 0) === P.phai.ck, P.rows.map((r) => [r.k, r.tm, r.ck]));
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
dat('mục còn thiếu, thu khác (tệp 290: bỏ danh sách không tính)', JSON.stringify(H.thieu) === '["Mặt bằng"]' && H.thu.length === 1 && H.thu[0].items.moves.length === 1 && H.khong === undefined, [H.thieu, H.thu]);

let G = goiLech({ tm: 50000, ck: -30000 }, { tm: { cach: 'ql', people: [{ employee_id: 3, amount: 30000 }, { employee_id: 4, amount: 0 }], reason: 'a' }, ck: { reason: 'b' } });
dat('gói lệch: quản lý chịu một phần, thừa', !G.loi.length && JSON.stringify(G.lech) === JSON.stringify([{ method: 'tien_mat', quan_chiu: 20000, reason: 'a', people: [{ employee_id: 3, amount: 30000 }] }, { method: 'chuyen_khoan', quan_chiu: -30000, reason: 'b', people: [] }]), G);
G = goiLech({ tm: 50000, ck: 0 }, { tm: { cach: 'quan', reason: ' ' } }); dat('thiếu lý do thì báo', G.loi.length === 1 && G.lech.length === 1 && G.lech[0].quan_chiu === 50000, G);
G = goiLech({ tm: 50000, ck: null }, { tm: { cach: 'ql', people: [{ employee_id: 3, amount: 60000 }], reason: 'x' } }); dat('quản lý chịu quá số thiếu thì báo', G.loi.length === 1, G);
G = goiLech({ tm: 50000 }, { tm: { cach: 'ql', people: [], reason: 'x' } }); dat('chọn quản lý chịu mà không gõ ai thì báo', G.loi.length === 1, G);
dat('khớp thì gói rỗng', goiLech({ tm: 0, ck: 0 }, {}).lech.length === 0);
// tệp 277: danh sách việc trước khi Chốt tiền — thanh tiến độ chỉ đếm việc chặn quản lý (dk.items); việc kế toán / Chủ không chặn
{
  const { danhSachViec, hanChotTien } = await import('../docs/js/chot_thang_tinh.js');
  const dk = { ok: false, items: [{ k: 'phieu', ok: true, n: 0, text: 'a' }, { k: 'ca', ok: false, n: 3, text: 'b' }, { k: 'kho', ok: false, n: 1, text: 'c' }, { k: 'het', ok: true, n: 0, text: 'd' }],
    xem: [{ k: 'kho_kt', n: 2, ai: 'kt', text: 'e' }, { k: 'hh_chot', n: 0, ai: 'kt', text: 'f' }, { k: 'giao_bu', n: 1, ai: 'nhac', text: 'g' }] };
  const rut = { ready: true, tm: { slips: [{ id: 1, amount: 0 }] }, ck: { slips: [] }, dups: [{}, {}] };
  const hm = { chi: [{ traNcc: true, n: 2 }], thieu: ['Mặt bằng'] };
  let V = danhSachViec({ dk, rut, khoOk: null, hm, rutCho: [{}] });
  const all = V.nhom.flatMap((g) => g.items); const by = (k) => all.find((x) => x.k === k);
  dat('việc chặn: đếm đúng 2/4', V.tong === 4 && V.xong === 2 && V.con === 2, V);
  dat('ba nhóm theo mẫu, kho ở Tiền nguyên liệu, đứng đầu nhóm', V.nhom.map((g) => g.g).join() === 'tien,nl,khac' && V.nhom[1].items[0].k === 'kho', V.nhom.map((g) => [g.g, g.items.map((x) => x.k)]));
  dat('kế toán = chờ (⏳), không chặn', by('kho_kt').cls === 'cho' && !by('kho_kt').chan && by('hh_chot').cls === 'ok', by('kho_kt'));
  dat('Chủ chưa xác nhận kho = chờ', by('kho_ok').cls === 'cho' && by('rut_cho').cls === 'cho', [by('kho_ok'), by('rut_cho')]);
  dat('số rút: thiếu tài khoản = nhắc 1', by('rut').cls === 'nhac' && by('rut').n === 1 && /tài khoản/.test(by('rut').text), by('rut'));
  dat('nhắc: ghi trùng / trả NCC / mục tháng', by('trung').n === 2 && by('tra_ncc').n === 2 && by('muc_thang').n === 1 && by('giao_bu').cls === 'nhac', all);
  dat('việc chặn chưa xong = todo', by('ca').cls === 'todo' && by('phieu').cls === 'ok', by('ca'));
  V = danhSachViec({ dk: { ok: true, items: [{ k: 'phieu', ok: true, n: 0 }] }, rut: { ...rut, chot: { by: 'x' } }, khoOk: { khop: true, by: 'Chủ' }, hm: { chi: [], thieu: [] }, rutCho: [] });
  dat('đã Chốt tiền: số rút không nhắc; Chủ đã xác nhận kho = xong', V.nhom.flatMap((g) => g.items).filter((x) => x.cls !== 'ok').map((x) => x.k).join() === 'trung' && V.con === 0, V.nhom);
  dat('không có dk: danh sách rỗng, không vỡ', danhSachViec({}).tong === 0);
  dat('hạn Chốt tiền = 05 tháng sau', hanChotTien('2026-11') === '2026-12-05' && hanChotTien('2026-12') === '2027-01-05', hanChotTien('2026-12'));
}
{ // tệp 279: câu xem trước của hộp Sửa khoản của ca (sửa thẳng ở Chốt tháng)
  const { suaThangXem } = await import('../docs/js/chot_thang_tinh.js');
  const L = (tm, ck = 0) => ({ tien_mat: tm, chuyen_khoan: ck });
  let c = suaThangXem({ lech_cu: L(-146000), lech_moi: L(-156000), bu: [{ report_id: 529, item: 'tien_mat', lech_cu: -146000, lech_moi: -156000, bu_cu: 0, bu_moi: -10000, xu_ly: true }] }, 529);
  dat('thiếu thêm → Quán chịu, giữ phần đã xử lý', /thiếu 146\.000 → thiếu 156\.000/.test(c[0]) && /giữ nguyên; web tự ghi Quán chịu 10\.000/.test(c[1]), c);
  c = suaThangXem({ lech_cu: L(-156000), lech_moi: L(-146000), bu: [{ report_id: 529, item: 'tien_mat', bu_cu: -10000, bu_moi: 0, xu_ly: true }] }, 529);
  dat('sửa ngược → bỏ dòng bù', /bỏ dòng bù đã ghi trước \(Quán chịu 10\.000\)/.test(c[1]), c);
  c = suaThangXem({ lech_cu: L(4000, 100000), lech_moi: L(4000, 120000), bu: [{ report_id: 146, item: 'chuyen_khoan', bu_cu: 0, bu_moi: 20000, xu_ly: true }] }, 146);
  dat('dư thêm → Thu khác, chỉ loại tiền đổi', /Chuyển khoản dư 100\.000 → dư 120\.000/.test(c[0]) && !/Tiền mặt/.test(c[0]) && /Thu khác 20\.000/.test(c[1]), c);
  c = suaThangXem({ lech_cu: L(0, 0), lech_moi: L(0, -20000), bu: [{ report_id: 513, item: 'chuyen_khoan', bu_cu: 0, bu_moi: 0, xu_ly: false }] }, 513);
  dat('ca chưa xử lý → không bù, số treo đổi theo', /khớp → thiếu 20\.000/.test(c[0]) && /chưa xử lý chênh lệch/.test(c[1]), c);
  c = suaThangXem({ lech_cu: L(-1000), lech_moi: L(-1000), bu: [] }, 1);
  dat('không đổi số', c.length === 1 && /không đổi/.test(c[0]), c);
  c = suaThangXem({ lech_cu: L(-10000), lech_moi: L(-11000), bu: [{ report_id: 1, item: 'tien_mat', bu_cu: -10000, bu_moi: -11000, xu_ly: true }, { report_id: 2, item: 'tien_mat', bu_cu: 0, bu_moi: 5000, xu_ly: true }] }, 1);
  dat('cộng dồn + chỉ lấy dòng của đúng ca', /Quán chịu 11\.000 \(trước đó Quán chịu 10\.000\)/.test(c[1]) && c.length === 2, c);
}
console.log(`${ok} ĐẠT, ${bad} HỎNG`); process.exit(bad ? 1 : 0);
