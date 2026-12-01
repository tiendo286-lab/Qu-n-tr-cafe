// Bài thử hàm thuần docs/js/chot_ca_ngay_tinh.js (Chốt ca xem từng ngày). Chạy: jsc -m kiem_tra/chot_ca_ngay_tinh.mjs
import { START, chuaDung, chuaXong, kepNgay, khoang, loaiO, mauNgay, ngayMo, phieuDo, soPhieu } from '../docs/js/chot_ca_ngay_tinh.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const J = (x) => JSON.stringify(x);
const T = '2026-12-03';

// ---- ngày được xem
ok(START === '2026-11-01', 'mốc bắt đầu');
ok(kepNgay('2026-12-01', T) === '2026-12-01' && kepNgay(T, T) === T, 'ngày hợp lệ giữ nguyên');
ok(kepNgay('2026-12-04', T) === T && kepNgay('2027-01-01', T) === T, 'ngày chưa tới → hôm nay');
ok(kepNgay('2026-10-31', T) === START, 'trước khi dùng web → ngày đầu');
ok(kepNgay('2026-02-31', T) === T && kepNgay('abc', T) === T && kepNgay('', T) === T && kepNgay(undefined, T) === T && kepNgay('2026-13-01', T) === T, 'sai dạng / ngày không có thật → hôm nay');

// ---- mở ngày nào
const mo = (o) => J(ngayMo({ today: T, gio: 10, dang: false, ...o }));
ok(mo({}) === J({ day: T, quaDem: false }), 'mặc định hôm nay');
ok(mo({ ngay: '2026-11-20' }) === J({ day: '2026-11-20', quaDem: false }), 'theo ?ngay=');
ok(mo({ ngay: '2026-12-09' }) === J({ day: T, quaDem: false }), '?ngay= chưa tới → hôm nay');
ok(mo({ tuan: '2026-11-30' }) === J({ day: T, quaDem: false }), '?tuan= cùng tuần với hôm nay → hôm nay');
ok(mo({ tuan: '2026-11-16' }) === J({ day: '2026-11-16', quaDem: false }) && mo({ tuan: '2026-11-18' }) === J({ day: '2026-11-16', quaDem: false }), '?tuan= tuần khác → Thứ 2 tuần đó');
ok(mo({ tuan: '2026-10-26' }) === J({ day: START, quaDem: false }), '?tuan= trước mốc → ngày đầu');
ok(mo({ ngay: '2026-11-20', tuan: '2026-11-30' }) === J({ day: '2026-11-20', quaDem: false }), '?ngay= thắng ?tuan=');
ok(mo({ gio: 0, dang: true }) === J({ day: '2026-12-02', quaDem: true }) && mo({ gio: 4, dang: true }) === J({ day: '2026-12-02', quaDem: true }), '0–4 giờ, hôm qua còn ca dở → hôm qua');
ok(mo({ gio: 5, dang: true }) === J({ day: T, quaDem: false }) && mo({ gio: 23, dang: true }) === J({ day: T, quaDem: false }), 'từ 5 giờ → hôm nay');
ok(mo({ gio: 1, dang: false }) === J({ day: T, quaDem: false }), 'hôm qua xong hết → hôm nay');
ok(mo({ gio: 1, dang: true, ngay: T }) === J({ day: T, quaDem: false }), 'có ?ngay= thì theo đường dẫn, kể cả lúc nửa đêm');
ok(mo({ gio: 1, dang: true, tuan: '2026-11-30' }) === J({ day: T, quaDem: false }), 'có ?tuan= cũng theo đường dẫn');
ok(J(ngayMo({ today: START, gio: 1, dang: true })) === J({ day: START, quaDem: false }), 'ngày đầu tiên không lùi nữa');

// ---- khoảng cần đọc
ok(J(khoang(T, T)) === J([['2026-11-20', T]]), `hôm nay: 13 ngày trước tới hôm nay ${J(khoang(T, T))}`);
ok(J(khoang('2026-11-25', T)) === J([['2026-11-19', T]]), 'ngày gần: gộp một khoảng, lùi 6 ngày trước ngày xem');
ok(J(khoang('2026-11-03', T)) === J([[START, T]]), 'không lùi quá mốc');
ok(J(khoang('2026-11-10', '2027-03-20')) === J([['2026-11-04', '2026-11-16'], ['2027-03-07', '2027-03-20']]), 'ngày quá xa: hai khoảng, mỗi khoảng ngắn');

// ---- quán chưa dùng phiếu: khoảng từ 7 ngày liền không có phiếu
const S = (...d) => new Set(d);
ok(chuaDung(S(), '2026-11-20', T) === true, 'không có phiếu nào → chưa dùng');
ok(chuaDung(S('2026-11-25'), '2026-11-24', T) === true && chuaDung(S('2026-11-25'), '2026-11-25', T) === false && chuaDung(S('2026-11-25'), '2026-11-26', T) === true, 'ngày có phiếu thì tính là dùng; trước và sau đều dài trên 7 ngày');
ok(chuaDung(S('2026-11-10', '2026-11-18'), '2026-11-14', T) === true, 'đúng 7 ngày liền (11–17) không phiếu');
ok(chuaDung(S('2026-11-10', '2026-11-17'), '2026-11-14', T) === false, '6 ngày liền thì vẫn là thiếu');
ok(chuaDung(S('2026-11-10', '2026-11-18'), '2026-11-11', T) === true && chuaDung(S('2026-11-10', '2026-11-18'), '2026-11-17', T) === true, 'hai đầu của khoảng cũng tính');
ok(chuaDung(S('2026-11-08'), '2026-11-07', T) === true && chuaDung(S('2026-11-07'), '2026-11-06', T) === false, 'sát mốc 01/11: khoảng 01–07 đủ 7 ngày, 01–06 thì không');
ok(chuaDung(S('2026-11-26'), '2026-12-02', T) === true && chuaDung(S('2026-11-27'), '2026-12-02', T) === false, 'sát hôm nay: 27/11–03/12 đủ 7 ngày, 28/11–03/12 thì không');

// ---- loại ô
const row = (o) => ({ id: 1, b: 1, d: '2026-12-01', s: 'Sáng', st: 'hoan_thanh', rc: 'chua', q: false, ds: null, ...o });
const lo = (r, o) => loaiO(r, { d: '2026-12-01', today: T, chua: false, ...o });
ok(lo(null) === 'miss' && lo(null, { chua: true }) === 'none' && lo(null, { d: T }) === 'none' && lo(null, { d: '2026-10-30' }) === 'none', 'không phiếu: thiếu / quán chưa dùng / hôm nay / trước mốc');
ok(lo(row({ st: 'dang_chot' })) === 'dang' && lo(row({ st: 'dang_chot', q: true })) === 'dang', 'đang chốt');
ok(lo(row({})) === 'ok' && lo(row({ rc: 'hoan_thanh' })) === 'ok', 'nhân viên: đã gửi = Xong');
ok(lo(row({ q: true, rc: 'hoan_thanh' })) === 'done', 'người đối soát: đối soát xong');
const ds = (st, thieu = [], xong = !thieu.length) => row({ q: true, ds: { recon: 'chua', viec: { xong, thieu }, tien: { st } } });
ok(lo(ds('kt')) === 'kt' && lo(ds('xn')) === 'wait' && lo(ds('red')) === 'wait' && lo(ds('ht')) === 'wait' && lo(ds('lech')) === 'hold' && lo(ds('ok', ['Chờ duyệt x2'])) === 'hold' && lo(ds('lech', ['Bàn giao'])) === 'wait', 'người đối soát: như dsKind của bảng cũ');
ok(lo(row({ q: true, rc: 'chua', ds: null })) === 'wait', 'có quyền mà thiếu chi tiết → coi là chưa đối soát, không báo xong');

// ---- màu ngày
ok(mauNgay(['done', 'miss', 'wait']) === 'miss' && mauNgay(['done', 'wait', 'kt']) === 'wait' && mauNgay(['dang', 'kt']) === 'dang' && mauNgay(['kt', 'hold']) === 'kt' && mauNgay(['hold', 'done']) === 'hold' && mauNgay(['done', 'none']) === 'done' && mauNgay(['ok', 'none']) === 'ok' && mauNgay(['none']) === 'none' && mauNgay([]) === 'none', 'màu nặng nhất: thiếu > chưa đối soát / đang chốt > chờ kế toán > đã bấm > xong');
ok(mauNgay(['wait', 'dang']) === 'wait' && mauNgay(['dang', 'wait']) === 'wait', 'chưa đối soát đứng trước đang chốt');
ok(chuaXong(['done', 'ok', 'none', 'wait', 'miss', 'dang', 'kt', 'hold']) === 5, 'số ca chưa xong');

// ---- phiếu còn dở 7 ngày trước
const L = [row({ id: 1, d: '2026-12-02', s: 'Sáng' }), row({ id: 2, d: '2026-12-02', s: 'Tối', st: 'dang_chot' }), ...['2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01'].flatMap((d, i) => ['Sáng', 'Chiều', 'Tối'].filter((s) => !(i === 4 && s === 'Chiều')).map((s, k) => row({ id: 100 + i * 3 + k, d, s }))), row({ id: 50, d: '2026-11-25', s: 'Sáng' })];
const So = soPhieu(L), Q = [{ id: 1, code: 'LHP', ca: ['Sáng', 'Chiều', 'Tối'] }];
const D1 = phieuDo({ quan: Q, S: So, today: T });
ok(J(D1.map((x) => [x.d, x.s, x.k, x.id])) === J([['2026-12-02', 'Chiều', 'miss', null], ['2026-12-02', 'Tối', 'dang', 2], ['2026-11-30', 'Chiều', 'miss', null]]), `mới nhất trước, trong ngày theo thứ tự ca ${J(D1.map((x) => [x.d, x.s, x.k, x.id]))}`);
ok(phieuDo({ quan: Q, S: So, today: T, boNgay: '2026-12-02' }).length === 1, 'bỏ ngày đang xem (đã hiện ở thẻ)');
ok(!D1.some((x) => x.d === T || x.d === '2026-11-25'), 'không tính hôm nay, không quá 7 ngày');
ok(phieuDo({ quan: [{ id: 9, code: 'X', ca: ['Sáng'] }], S: So, today: T }).length === 0, 'quán chưa dùng phiếu thì không nhắc');
ok(phieuDo({ quan: [...Q, { id: 2, code: 'ĐK', ca: ['Sáng'] }], S: soPhieu([...L, row({ id: 70, b: 2, d: '2026-12-01' })]), today: T }).filter((x) => x.b === 2).length >= 1 && phieuDo({ quan: [...Q, { id: 2, code: 'ĐK', ca: ['Sáng'] }], S: soPhieu([...L, row({ id: 70, b: 2, d: '2026-12-01' })]), today: T })[0].code === 'LHP', 'nhiều quán: cùng ngày thì theo thứ tự quán');
ok(phieuDo({ quan: Q, S: soPhieu([]), today: '2026-11-03' }).every((x) => x.d >= START), 'không nhắc trước mốc');
ok(So.o.get('1|2026-12-02|Tối').id === 2 && So.coNgay.get(1).has('2026-12-02') && !So.coNgay.get(2), 'bảng tra phiếu');
ok(soPhieu(null) === null, 'chưa đọc được danh sách → null');

// ---- các chỗ thử đột biến từng lọt
ok(kepNgay('2026-11-31', T) === T, '31/11 không có thật → hôm nay, không tự nhảy sang 1/12');
ok(lo(ds('ok', [], false)) === 'wait', 'phần việc chưa xong mà không ghi thiếu gì → chưa đối soát');
const L2 = [...L.filter((x) => !(x.d === '2026-11-26' && x.s === 'Tối')), row({ id: 60, d: T, s: 'Sáng', st: 'dang_chot' })];
const D2 = phieuDo({ quan: Q, S: soPhieu(L2), today: T });
ok(D2.some((x) => x.d === '2026-11-26' && x.s === 'Tối' && x.k === 'miss') && !D2.some((x) => x.d === T), 'đủ 7 ngày trước, không tính phiếu đang chốt của hôm nay');
ok(phieuDo({ quan: Q, S: soPhieu([row({ id: 1, d: '2026-10-31', st: 'dang_chot' }), row({ id: 2, d: '2026-11-01' }), row({ id: 3, d: '2026-11-02' })]), today: '2026-11-03' }).every((x) => x.d >= START), 'phiếu dở trước mốc không nhắc');
ok(!phieuDo({ quan: [{ ...Q[0], ca: ['Sáng', 'Chiều'] }], S: So, today: T }).some((x) => x.s === 'Tối'), 'ca quán không bật thì không nhắc');

print(hong.length ? `HỎNG ${hong.length}/${n}:\n- ${hong.join('\n- ')}` : `ĐẠT ${n}/${n}`);
if (hong.length) throw new Error('hỏng');
