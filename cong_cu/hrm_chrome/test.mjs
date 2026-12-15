// node cong_cu/hrm_chrome/test.mjs
import assert from 'node:assert/strict';
import { kyThang, thangTuDong, thangTruoc, vnClock, denGio, trangDieuKhien, lenhHopLe, webView, base64 } from './core.mjs';

assert.deepEqual(kyThang('2026-11'), { nhan: 'Tháng 11 năm 2026', ky: '01/11/2026 - 30/11/2026' });
assert.deepEqual(kyThang('2026-12'), { nhan: 'Tháng 12 năm 2026', ky: '01/12/2026 - 31/12/2026' });
assert.deepEqual(kyThang('2027-02'), { nhan: 'Tháng 02 năm 2027', ky: '01/02/2027 - 28/02/2027' });
assert.deepEqual(kyThang('2028-02').ky, '01/02/2028 - 29/02/2028');
assert.throws(() => kyThang('2026-13'));
assert.equal(thangTruoc('2027-01'), '2026-12');
assert.deepEqual(thangTuDong('2026-12-05'), ['2026-11', '2026-12']);
assert.deepEqual(thangTuDong('2026-12-06'), ['2026-12']);
assert.deepEqual(thangTuDong('2027-01-01'), ['2026-12', '2027-01']);
// 01:30 UTC = 08:30 giờ VN
const t0830 = Date.UTC(2026, 11, 15, 1, 30), t0829 = Date.UTC(2026, 11, 15, 1, 29);
assert.deepEqual(vnClock(t0830), { day: '2026-12-15', minutes: 510 });
assert.equal(vnClock(Date.UTC(2026, 11, 15, 17, 30)).day, '2026-12-16');
assert.equal(denGio({ enabled: true }, t0830), true);
assert.equal(denGio({ enabled: true }, t0829), false);
assert.equal(denGio({ enabled: false }, t0830), false);
assert.equal(denGio({ enabled: true, okDay: '2026-12-15' }, t0830), false);
assert.equal(denGio({ enabled: true, autoDay: '2026-12-15', autoAt: t0830 }, t0830 + 59 * 60000), false);   // lỗi lúc 08:30 → chưa tới 1 giờ
assert.equal(denGio({ enabled: true, autoDay: '2026-12-15', autoAt: t0830 }, t0830 + 60 * 60000), true);
assert.equal(denGio({ enabled: true, autoDay: '2026-12-14', autoAt: t0830 - 3600000 * 23 }, t0830), true);
const W = 'https://tiendo286-lab.github.io/Qu-n-tr-cafe/';
assert.equal(trangDieuKhien(W + '#/quan-ly/chot-thang/luong-ngay?thang=2026-11'), true);
assert.equal(trangDieuKhien(W + 'index.html#/quan-ly/chot-thang/luong-ngay'), true);
assert.equal(trangDieuKhien(W + '#/ke-toan/fabi'), false);
assert.equal(trangDieuKhien('https://evil.example/Qu-n-tr-cafe/#/quan-ly/chot-thang/luong-ngay'), false);
assert.equal(trangDieuKhien('https://tiendo286-lab.github.io/khac/#/quan-ly/chot-thang/luong-ngay'), false);
assert.equal(lenhHopLe({ v: 1, type: 'state' }), true);
assert.equal(lenhHopLe({ v: 1, type: 'run', month: '2026-11' }), true);
assert.equal(lenhHopLe({ v: 1, type: 'run', month: '2026-1' }), false);
assert.equal(lenhHopLe({ v: 1, type: 'run' }), false);
assert.equal(lenhHopLe({ v: 1, type: 'state', url: 'x' }), false);
assert.equal(lenhHopLe({ v: 1, type: 'enable', value: true }), false);   // web không tắt / bật lịch được
const v = webView({ enabled: true, run: { status: 'success', month: '2026-12', message: 'ok', finished: 5 }, last: { '2026-12': { at: 5, trang: 'da_luu' } } }, '0.1.0');
assert.equal(v.bridgeVersion, 1); assert.equal(v.status, 'success'); assert.equal(v.last['2026-12'].trang, 'da_luu');
const big = new Uint8Array(100000).map((_, i) => i % 256);
assert.deepEqual(Uint8Array.from(atob(base64(big)), (c) => c.charCodeAt(0)), big);
console.log('core.mjs: đạt hết');
