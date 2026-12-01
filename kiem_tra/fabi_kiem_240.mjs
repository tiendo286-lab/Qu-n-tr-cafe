// Tệp 240: bộ kiểm file Fabi (parseDetail.kiem) + đọc số tiền dán. Chạy từ gốc kho: jsc -m kiem_tra/fabi_kiem_240.mjs (không cần thư viện Excel: đưa thẳng bảng ô)
import { moneyBad, parseMoney } from '../docs/js/tien.js';
const src = readFile('docs/js/pages/ke_toan_fabi.js');
const parseDetail = new Function(src.slice(src.indexOf('export function parseDetail'), src.indexOf('// Bảng tuần')).replace('export function', 'function') + '; return parseDetail;')();
let n = 0; const bad = []; const ok = (c, t, x) => { n++; if (!c) bad.push(t + ' ' + JSON.stringify(x)); };
const bang = (o = {}) => { const g = { ma: '#X1', mo: 'Mở: 10/11/2026 06:50', dong: 'Đóng: 10/11/2026 12:05', dau: 1000000, cuoi: 1300000, net: 500000, hd: 10, ck: 200000, tm: 300000, pay: true, to: true, no: [], sua: [], sl: 10, ...o };
  const r = [['BÁO CÁO CA CHI TIẾT — Quán Một'], [`Mã ca: ${g.ma}`, g.mo, g.dong], [], ['Số dư đầu ca', g.dau], ['Số dư cuối ca', g.cuoi], ['Doanh thu (net)', g.net], ['Tổng số hoá đơn', g.hd], []];
  if (g.pay) r.push(['PHƯƠNG THỨC THANH TOÁN'], ['Tên', 'Tiền'], ['CHUYỂN KHOẢN', g.ck], ['Tiền mặt', g.tm], ['TỔNG', g.net], []);
  if (g.no.length) r.push(['PHIẾU THANH TOÁN NỢ'], ['Tên', 'Tiền'], ...g.no, []); if (g.sua.length) r.push(['HOÁ ĐƠN SỬA/XOÁ'], ['Mã', 'Tiền'], ...g.sua, []);
  if (g.to) r.push(['THÔNG TIN TỜ TIỀN'], ['Mệnh giá', 'SL', 'Tổng'], [100000, 10, 1000000], [50000, g.to50 ?? 6, (g.to50 ?? 6) * 50000], []); r.push(['MÓN'], ['Tên', 'SL', 'Tiền'], ['Cà phê', g.sl, 500000], []); return r; };
const kiem = (o) => { const raw = bang(o); const X = { utils: { sheet_to_json: () => raw } }; return parseDetail.kiem(raw, parseDetail(X, { SheetNames: ['a'], Sheets: { a: {} } })); };
for (const [t, o, c] of [['thiếu phương thức', { pay: false }, 'Phương thức'], ['ô tiền mặt trống', { tm: null }, 'Tiền mặt'], ['net trống', { net: null }, 'Doanh thu'], ['dạng chữ 300,000', { tm: '300,000' }, 'là chữ'], ['dạng chữ 300.000', { tm: '300.000' }, 'là chữ'], ['lẻ', { tm: 300000.5 }, 'lẻ'], ['âm', { tm: -1 }, 'âm'],
  ['đầu trống', { dau: null }, 'Số dư đầu'], ['mở dạng số Excel', { mo: 46336.28 }, 'mở ca'], ['mở d/m', { mo: 'Mở: 9/11/2026 6:50' }, 'mở ca'], ['ngày 31/02', { mo: 'Mở: 31/02/2026 06:50' }, 'mở ca'], ['chưa đóng', { dong: 'Đóng: -' }, 'đóng ca'], ['tổng khác net', { ck: 1 }, 'khác Doanh thu'], ['mã trống', { ma: '' }, 'mã ca'], ['trả nợ trống', { no: [['Tiền mặt', null]] }, 'nợ']]) { const l = kiem(o); ok(l.some((x) => x.includes(c)), 'từ chối ' + t, l); }
for (const [t, o] of [['bình thường', {}], ['tiền mặt 0', { tm: 0, ck: 500000 }], ['hoá đơn huỷ', { sua: [['A1', 5000]] }], ['khách trả nợ', { no: [['Tiền mặt', 50000]] }], ['món trống số', { sl: null }], ['chênh lệch âm', { to50: 1 }], ['thiếu tờ tiền', { to: false }], ['đóng qua nửa đêm', { mo: 'Mở: 10/11/2026 17:30', dong: 'Đóng: 11/11/2026 00:20' }]]) { const l = kiem(o); ok(!l.length, 'nhận ' + t, l); }
ok(parseDetail.ca('10/11/2026 06:50') === 'ca Sáng 10/11', 'tên ca');
for (const [s, v] of [['12,345,678.00', 12345678], ['12.345.678,00', 12345678], ['12,345,678.0', 12345678], ['1.234.56', 123456], ['1.2345', 12345], ['12.345.678', 12345678], ['500.000đ', 500000], ['', null]]) ok(parseMoney(s) === v, 'parseMoney ' + s, parseMoney(s));
for (const s of ['1.5tr', '-500.000', '12,345,678.50', 'abc']) ok(moneyBad(s), 'moneyBad ' + s); for (const s of ['', '1.234.56', '500.000đ', '500,000 VND', '12,345,678.00', '1 000 000']) ok(!moneyBad(s), 'được ' + s, moneyBad(s));
print(bad.length ? 'HỎNG ' + bad.join(' | ') : `ĐẠT ${n}/${n}`);
