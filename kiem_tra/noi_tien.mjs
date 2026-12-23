// Bài thử docs/js/noi_tien.js — dòng nhỏ ngay dưới mỗi phiếu tiền (tệp 287, anh Tiến 07/12/2026). Chạy: jsc -m kiem_tra/noi_tien.mjs
import { NT_STYLE, dongDuoi, noiChu } from '../docs/js/noi_tien.js';
// 23/12 (hạng mục 10): trước đây nạp str từ ui.js?v=2026.12.07.1 — số bản web đổi là thành hai bản ui.js khác nhau, str không đọc được html`` của trang
// (bài báo HỎNG 5/22 mà mã thoát vẫn 0). Nay lấy chuỗi qua symbol như kiem_tra/hrm_ct.mjs → không phụ thuộc số bản.
const str = (h) => { const k = Object.getOwnPropertySymbols(h || {})[0]; return k ? h[k] : String(h ?? ''); };

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };

const no83 = { noi: 'Ca Chiều 14/11', noi_ca: 202, ai: 'Chủ ghi (Chủ)', meta: 'Đã thành nợ', luc: '2026-11-14 17:48', luc_kieu: 'ghi', pm: 'tm' };
ok(noiChu(no83) === 'Ca Chiều 14/11 · Chủ ghi (Chủ), Đã thành nợ · 17:48 14/11 · Tiền mặt', 'đủ 4 ý: ' + noiChu(no83));
ok(noiChu({ ...no83, luc_kieu: 'gui_phieu', meta: null, ai: 'Nhân viên ghi (4 – A)' }) === 'Ca Chiều 14/11 · Nhân viên ghi (4 – A) · gửi phiếu 17:48 14/11 · Tiền mặt', 'dòng phiếu ca: gửi phiếu');
ok(noiChu({ ...no83, sua_luc: '2026-12-03 21:05' }) === 'Ca Chiều 14/11 · Chủ ghi (Chủ), Đã thành nợ · 17:48 14/11 · sửa 21:05 03/12 · Tiền mặt', 'có giờ sửa');
ok(noiChu({ noi: 'Ngoài ca 03/11', ai: null, luc: null, pm: 'ck' }) === 'Ngoài ca 03/11 · Chuyển khoản', 'thiếu ai / giờ → bỏ ý, không " ·  · "');
ok(noiChu({ noi: 'Ca Sáng 01/11', ai: 'Web tự ghi', meta: 'Theo phiếu đã đối soát / Fabi', pm: 'tm' }) === 'Ca Sáng 01/11 · Web tự ghi, Theo phiếu đã đối soát / Fabi · Tiền mặt', 'web tự ghi');
ok(noiChu({ ...no83, meta: 'Chủ ghi (Chủ)' }) === 'Ca Chiều 14/11 · Chủ ghi (Chủ) · 17:48 14/11 · Tiền mặt', 'meta trùng chữ ai → không lặp');
ok(noiChu({ ...no83 }, { meta: false }) === 'Ca Chiều 14/11 · Chủ ghi (Chủ) · 17:48 14/11 · Tiền mặt', 'tắt meta');
ok(noiChu({ noi: 'Ngoài ca 03/11', kind: 'ck' }) === 'Ngoài ca 03/11 · Chuyển khoản' && noiChu({ noi: 'Ngoài ca 03/11', kind: 'muon' }) === 'Ngoài ca 03/11 · Tiền mặt', 'loại tiền theo kind của nợ (ck / muon)');
ok(noiChu({ noi: 'Ngoài ca 03/11', kind: 'bill' }) === 'Ngoài ca 03/11', 'nợ hoá đơn: không ghi loại tiền');
ok(noiChu({ noi: 'Ngoài ca 03/11', kind: 'muon', collect_kind: 'chuyen_khoan' }) === 'Ngoài ca 03/11 · Tiền mặt' && noiChu({ noi: 'Ngoài ca 03/11', kind: 'bill', collect_kind: 'chuyen_khoan' }) === 'Ngoài ca 03/11', 'dòng ghi nợ: loại tiền theo lúc ghi (kind), không lấy loại tiền lúc trả (collect_kind)');
ok(noiChu({ thu_noi: 'Ngoài ca 20/11', paid_kind: 'chuyen_khoan' }, { thu: true }) === 'Ngoài ca 20/11 · Chuyển khoản', 'lần thu nợ: loại tiền theo paid_kind (Công nợ) khi không có collect_kind');
ok(noiChu({}) === '' && noiChu(null) === '', 'không có gì → chuỗi rỗng');

// dòng thu nợ: dùng các trường thu_* (o.thu)
const thu = { thu_noi: 'Ngoài ca 20/11', thu_ai: 'Quản lý ghi (2 – B)', thu_luc: '2026-11-20 09:00', collect_kind: 'tien_mat' };
ok(noiChu(thu, { thu: true }) === 'Ngoài ca 20/11 · Quản lý ghi (2 – B) · 09:00 20/11 · Tiền mặt', 'lần thu nợ: ' + noiChu(thu, { thu: true }));

const h = str(dongDuoi(no83));
ok(h.includes('class="nt-duoi"') && h.includes('href="#/ca/phieu?id=202"') && h.includes('>Ca Chiều 14/11</a>'), 'có đường mở ca: ' + h);
ok(!str(dongDuoi({ noi: 'Ngoài ca 03/11' })).includes('<a'), 'ngoài ca: không có đường');
ok(str(dongDuoi({ noi: 'Ca <b>', noi_ca: 1, ai: '<x>' })).includes('&lt;x&gt;') && !str(dongDuoi({ noi: 'Ca', ai: '<x>' })).includes('<x>'), 'thoát ký tự');
ok(str(dongDuoi({})) === '', 'không có nơi → không vẽ');
ok(str(dongDuoi(thu, { thu: true })).includes('Ngoài ca 20/11'), 'vẽ dòng thu nợ');

ok(noiChu({ noi: 'Ca Sáng 05/11', pm: 'ck' }, { them: ['Người nợ: Anh Dũng'] }) === 'Ca Sáng 05/11 · Chuyển khoản · Người nợ: Anh Dũng', 'thêm ý cuối dòng (người nợ)');
ok(noiChu({ noi: 'Ca Sáng 18/11', ai: 'Nhân viên ghi (A)', meta: 'Phiếu ca', pm: 'tm' }) === 'Ca Sáng 18/11 · Nhân viên ghi (A) · Tiền mặt' && noiChu({ noi: 'Ngoài ca 18/11', ai: 'Quản lý ghi (B)', meta: 'Quản lý tạo' }) === 'Ngoài ca 18/11 · Quản lý ghi (B)', 'bỏ chữ cũ lặp ý ai ghi (Phiếu ca / Quản lý tạo)');
ok(str(dongDuoi(thu, { thu: true, dau: 'Thu nợ: ' })).includes('>Thu nợ: Ngoài ca 20/11') && noiChu({ ...thu, thu_noi_ca: 5 }, { thu: true, dau: 'Thu nợ: ' }).startsWith('Thu nợ: Ngoài ca 20/11') && str(dongDuoi({ ...no83 }, { dau: 'Ghi: ' })).includes('Ghi: <a href="#/ca/phieu?id=202">'), 'chữ đầu dòng (dau) đứng trước nơi, ngoài đường mở ca');
ok(str(NT_STYLE).startsWith('<style>') && str(NT_STYLE).includes('.nt-duoi'), 'kiểu chữ là thẻ style');

if (hong.length) { print('HỎNG ' + hong.length + '/' + n); hong.forEach((m) => print('  - ' + m)); throw new Error('noi_tien: HỎNG ' + hong.length + '/' + n); } else print('ĐẠT ' + n + '/' + n);
