// Tệp 343 (rà soát 23/12/2026, hạng mục 2 Tiền): luật mới ở phần tính trên web.
// Chạy: jsc -m kiem_tra/tien_343_tinh.mjs
import { dayChain, caChecks, FLOAT } from '../docs/js/so_thu_chi_tinh.js';
import { suaThangXem, thuTheoNgay } from '../docs/js/chot_thang_tinh.js';
let n = 0; const ok = (ten, dk, x) => { if (!dk) throw new Error('KIỂM TRA THẤT BẠI: ' + ten + ' ' + JSON.stringify(x)); n += 1; };
const it = (ca, book, col, amount, pm = 'tm') => ({ ca_id: ca, book, pm, col, amount });
// ca Sáng Thu theo ngày: mở 1.000.000, doanh thu tiền mặt 600.000 → két 1.600.000
const ca = (id, shift, start, mode = 'ngay') => ({ id, date: '2026-12-01', shift, cash_mode: mode, start_tm: start, fabi: { has: false }, nv: { opening: start } });
const D1 = { cas: [ca(1, 'Sáng', 1000000), ca(2, 'Chiều', 1000000)], items: [it(1, 'thu', 'dt', 600000)] };
const c1 = dayChain(D1, '2026-12-01');
ok('ca trước để lại hơn gối đầu, ca sau mở đúng gối đầu → phải là gối đầu', c1.get(2).expOpen === FLOAT && c1.get(2).rut === 600000, c1.get(2));
ok('ô Tiền mở ca báo đúng, ghi phần nộp quỹ', (() => { const m = caChecks(D1.cas[1], c1.get(2)).find((k) => k.k === 'mo'); return m.st === 'ok' && /nộp quỹ khi giao ca/.test(m.txt) && /600\.000/.test(m.txt); })(), caChecks(D1.cas[1], c1.get(2)).find((k) => k.k === 'mo'));
// ca sau mở 1.200.000 (không phải gối đầu) → vẫn so với két ca trước, báo thiếu
const D2 = { cas: [ca(1, 'Sáng', 1000000), ca(2, 'Chiều', 1200000)], items: [it(1, 'thu', 'dt', 600000)] };
const c2 = dayChain(D2, '2026-12-01');
ok('ca sau mở khác gối đầu → phải là két ca trước', c2.get(2).expOpen === 1600000 && c2.get(2).rut === 0, c2.get(2));
ok('báo thiếu khi giao ca', caChecks(D2.cas[1], c2.get(2)).find((k) => k.k === 'mo').st === 'red');
// ca trước để lại đúng bằng / ít hơn gối đầu → không có phần nộp quỹ
const D3 = { cas: [ca(1, 'Sáng', 1000000), ca(2, 'Chiều', 1000000)], items: [it(1, 'chi', 'chi', 50000)] };
const c3 = dayChain(D3, '2026-12-01');
ok('ca trước để lại ít hơn gối đầu → ca sau mở gối đầu là THỪA, vẫn báo', c3.get(2).expOpen === 950000 && c3.get(2).rut === 0 && caChecks(D3.cas[1], c3.get(2)).find((k) => k.k === 'mo').st === 'red', c3.get(2));
// ca trước Thu theo ca: như cũ
const D4 = { cas: [ca(1, 'Sáng', 1000000, 'ca'), ca(2, 'Chiều', 1000000)], items: [it(1, 'thu', 'dt', 600000)] };
ok('ca trước Thu theo ca: phải là gối đầu, không ghi nộp quỹ', dayChain(D4, '2026-12-01').get(2).expOpen === FLOAT && dayChain(D4, '2026-12-01').get(2).rut === 0);

// sửa thẳng ở Chốt tháng: ca đang khớp thành lệch lớn → câu báo ca tự mở lại
const kq = { lech_cu: { tien_mat: 0, chuyen_khoan: 0 }, lech_moi: { tien_mat: 20000, chuyen_khoan: 0 }, mo_lai: false,
  bu: [{ report_id: 9, item: 'tien_mat', lech_cu: 0, lech_moi: 20000, bu_cu: 0, bu_moi: 0, xu_ly: false, mo_lai: true }] };
ok('xem trước báo ca TỰ MỞ LẠI', suaThangXem(kq, 9).some((x) => /TỰ MỞ LẠI/.test(x)), suaThangXem(kq, 9));
const kq2 = { ...kq, bu: [{ ...kq.bu[0], mo_lai: false }] };
ok('không mở lại thì giữ câu cũ', suaThangXem(kq2, 9).some((x) => /ca chưa xử lý chênh lệch/.test(x)) && !suaThangXem(kq2, 9).some((x) => /TỰ MỞ LẠI/.test(x)));

// bảng thu theo ngày lấy số đã đối soát (nv), không lấy số nhân viên gõ (nv_raw)
const T = thuTheoNgay({ totals: { revenue: 2000000, thu: 0 }, moves: [], entries: [], ext: [] },
  { cas: [{ id: 9, date: '2026-12-01', shift: 'Chiều', done: true, nv: { revenue: 2000000 }, nv_raw: { revenue: 2100000 } }] });
ok('doanh thu theo ngày = số đã đối soát, khớp đầu trang', T.tong.dt === 2000000 && T.khopDt === true, T.tong);
print('ĐẠT ' + n + ' kiểm tra');
