// Đọc số trong file Excel phiếu xuất của kho (nhap_hang.js parseNum) — rà soát giao hàng đợt 4 (22/12/2026, mục 27):
// ô chữ "0.500" / "0,500" là nửa (0,5), không phải 500. Chạy: jsc -m kiem_tra/nhap_hang_so.mjs
import { parseNum } from '../docs/js/nhap_hang.js';
let n = 0; const loi = [];
const eq = (v, can) => { n += 1; const r = parseNum(v); if (r !== can) loi.push(`ý ${n}: [${v}] → ${r}, cần ${can}`); };
eq('0.500', 0.5); eq('0,500', 0.5); eq('-0.250', -0.25); eq('00.500', 0.5);
eq('1.500', 1500); eq('12.000', 12000); eq('1.234.567', 1234567); eq('1.500,25', 1500.25); eq('1,500', 1500); eq('1,234,567.5', 1234567.5);
eq('0,5', 0.5); eq('2.5', 2.5); eq(3, 3); eq('', null); eq('abc', null); eq(' 4 517 ', 4517);
if (loi.length) { print('HỎNG ' + loi.length + '/' + n + '\n' + loi.join('\n')); throw new Error('hỏng'); }
print('ĐẠT ' + n + '/' + n);
