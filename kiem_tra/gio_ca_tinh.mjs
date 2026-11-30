// Bài thử hàm thuần docs/js/gio_ca_tinh.js (tệp 235: giờ lạ ở phiếu chốt ca). Chạy: jsc -m kiem_tra/gio_ca_tinh.mjs
import { gioLa, khoaGio, phut } from '../docs/js/gio_ca_tinh.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const S = (a, b, o = {}) => ({ employee_id: 7, name: 'Trần Văn Bình', worked: true, time_in: a, time_out: b, sched: null, ...o });
const CA = { 'Sáng': ['06:45', '12:30'], 'Chiều': ['12:30', '17:30'], 'Tối': ['17:30', '23:00'] };
const C = (shift, o = {}) => ({ shift, start: CA[shift][0], end: CA[shift][1], branch_id: 1, ...o });
const K = (shift, a, b, o = {}) => ({ employee_id: 7, report_id: 9, shift, branch_id: 2, branch: 'ĐK', time_in: a, time_out: b, lich_ft: false, ...o });
const FT = [{ start: '06:45', end: '15:00' }, { start: '15:00', end: '23:00' }];
const la = (s, c, khac = [], ft = []) => gioLa(s, c, { ft, khac });
const k = (...a) => la(...a).map((x) => x.k).join();
const chu = (...a) => la(...a).map((x) => x.chu).join(' ');

ok(phut('06:45') === 405 && phut('6:45') === 405 && phut('23:00:00') === 1380 && phut('00:00') === 0 && phut('') === null && phut(null) === null && phut('abc') === null && phut('12:5') === null, 'đọc giờ');
// giờ thường
ok(k(S('06:45', '12:30'), C('Sáng')) === '' && k(S('12:30', '17:30'), C('Chiều')) === '' && k(S('17:30', '23:00'), C('Tối')) === '' && k(S('17:30', '23:20'), C('Tối')) === '', 'giờ thường: không báo');
ok(k(S('18:00', '22:00', { worked: false }), C('Chiều')) === '' && k(S('', '17:30'), C('Chiều')) === '' && k(S('12:30', null), C('Chiều')) === '' && k(S('17:30', '12:30'), C('Chiều')) === '' && k(S('12:30', '12:30'), C('Chiều')) === '' && k(S('12:30', '00:30'), C('Chiều')) === '' && k(S('00:30', '00:30'), C('Tối')) === '' && k(S('17:30', '02:01'), C('Tối')) === '', 'người nghỉ, thiếu giờ, giờ ngược: chỗ khác đã chặn, ở đây không báo');
ok(gioLa(S('12:30', '17:30'), C('Chiều'), null).length === 0 && gioLa(S('18:00', '22:00'), C('Chiều'), null).length === 1 && gioLa(S('12:30', '17:30'), C('Chiều'), {}).length === 0, 'chưa đọc được phiếu khác: vẫn báo giờ ngoài ca');
// trùng giờ
ok(chu(S('12:30', '17:30'), C('Chiều'), [K('Chiều', '12:30', '17:30')]) === 'Đang ghi làm ở ĐK ca Chiều 12:30–17:30, trùng 5 giờ.', 'trùng cả ca ở quán khác');
ok(/trùng 30 phút\.$/.test(chu(S('12:00', '17:30'), C('Chiều'), [K('Sáng', '06:45', '12:30')])) && /trùng 1 phút\.$/.test(chu(S('12:29', '17:30'), C('Chiều'), [K('Sáng', '06:45', '12:30')])) && /trùng 1 giờ 5 phút\.$/.test(chu(S('12:30', '17:30'), C('Chiều'), [K('Tối', '16:25', '23:00')])), 'số phút trùng, 1 phút cũng báo');
ok(k(S('12:30', '17:30'), C('Chiều'), [K('Sáng', '06:45', '12:30')]) === '' && k(S('12:30', '17:30'), C('Chiều'), [K('Tối', '17:30', '23:00')]) === '', 'nối giờ nhau: không trùng');
ok(k(S('12:30', '17:30'), C('Chiều'), [K('Chiều', '12:30', '17:30', { employee_id: 8 })]) === '', 'người khác: không liên quan');
ok(k(S('12:30', '17:30'), C('Chiều'), [K('Chiều', '', '17:30'), K('Chiều', '17:30', '12:30'), K('Chiều', null, null)]) === '', 'phiếu kia thiếu giờ / giờ ngược: bỏ qua');
ok(k(S('17:30', '00:30'), C('Tối'), [K('Tối', '22:00', '23:00')]) === 'trung,dai' && /trùng 2 giờ 30 phút/.test(chu(S('17:30', '23:30'), C('Tối'), [K('Tối', '21:00', '01:00')])), 'ca Tối về sau nửa đêm, cả hai phía');
ok(la(S('06:45', '17:30'), C('Sáng'), [K('Chiều', '12:30', '17:30'), K('Sáng', '06:45', '12:30', { branch: 'HS', report_id: 10 })]).filter((x) => x.k === 'trung').length === 2, 'trùng hai phiếu: báo cả hai');
// FULL TIME: người nằm hai phiếu cùng quán không phải là trùng (cùng luật máy chủ)
const CQ = (shift, a, b, o = {}) => K(shift, a, b, { branch_id: 1, branch: 'LHP', ...o });
ok(k(S('06:45', '15:00'), C('Sáng'), [CQ('Chiều', '06:45', '15:00')], FT) === '' && k(S('12:30', '15:00'), C('Chiều'), [CQ('Sáng', '06:45', '15:00')], FT) === '' && k(S('15:00', '23:00'), C('Tối'), [CQ('Chiều', '15:00', '23:00')], FT) === '', 'cặp FULL TIME: không báo');
ok(k(S('06:45', '15:00'), C('Sáng'), [CQ('Chiều', '06:45', '15:00')], []) .includes('trung'), 'quán không có ca FULL TIME: báo');
ok(k(S('06:45', '15:00'), C('Sáng'), [K('Chiều', '06:45', '15:00')], FT).includes('trung'), 'khác quán: báo');
ok(k(S('06:45', '12:30'), C('Sáng'), [CQ('Chiều', '12:00', '15:00')], FT) === 'trung', 'hai phiếu chồng giờ, không phiếu nào đúng giờ FULL TIME, không có lịch FULL TIME: báo');
ok(k(S('06:45', '12:30'), C('Sáng'), [CQ('Chiều', '12:00', '15:00', { lich_ft: true })], FT) === '' && k(S('06:45', '12:30', { sched: { shift: 'FULL TIME CA SÁNG', start: '06:45', end: '15:00' } }), C('Sáng'), [CQ('Chiều', '12:00', '15:00')], FT) === '', 'có lịch FULL TIME ở một trong hai phiếu: không báo');
ok(k(S('06:45', '15:00'), C('Sáng'), [CQ('Tối', '14:00', '23:00')], FT).includes('trung') && k(S('06:45', '15:00'), C('Sáng'), [CQ('Tối', '06:45', '15:00')], FT).includes('trung'), 'không phải hai ca liền: báo, dù giờ đúng ca FULL TIME');
ok(k(S('06:45', '15:00'), C('Sáng'), [CQ('Chiều', '06:45', '17:30')], FT).includes('trung') && k(S('08:00', '15:00'), C('Sáng'), [CQ('Chiều', '12:30', '15:00', { lich_ft: true })], FT).includes('trung'), 'hợp hai khoảng lệch quá 60 phút so với giờ FULL TIME: báo');
ok(k(S('07:45', '15:00'), C('Sáng'), [CQ('Chiều', '12:30', '16:00', { lich_ft: true })], FT) === '', 'lệch đúng 60 phút: vẫn là FULL TIME');
// ngoài ca
ok(chu(S('18:00', '22:00'), C('Chiều')) === 'Giờ 18:00–22:00 không thuộc ca Chiều (12:30–17:30).', 'giờ ngoài ca');
ok(k(S('17:30', '23:00'), C('Chiều')) === 'ngoai_ca' && k(S('06:45', '12:30'), C('Chiều')) === 'ngoai_ca' && k(S('17:29', '17:59'), C('Chiều')) === '', 'chạm mép ca là ngoài ca, lấn 1 phút thì không');
ok(k(S('06:45', '12:00', { sched: { shift: 'FULL TIME CA SÁNG', start: '06:45', end: '15:00' } }), C('Chiều')) === '', 'có lịch FULL TIME phủ giờ đó: không báo ngoài ca');
// dài bất thường: từ 60 phút
ok(chu(S('12:30', '23:00'), C('Chiều')) === 'Về 23:00, muộn hơn giờ ca 5 giờ 30 phút.' && chu(S('05:00', '12:30'), C('Sáng')) === 'Đến 05:00, sớm hơn giờ ca 1 giờ 45 phút.', 'về muộn, đến sớm');
ok(k(S('12:30', '18:30'), C('Chiều')) === 'dai' && k(S('12:30', '18:29'), C('Chiều')) === '' && k(S('11:30', '17:30'), C('Chiều')) === 'dai' && k(S('11:31', '17:30'), C('Chiều')) === '', 'đúng 60 phút thì hỏi, 59 phút thì không');
ok(la(S('05:00', '14:00'), C('Sáng')).length === 2 && k(S('05:00', '14:00'), C('Sáng')) === 'dai,dai', 'vừa đến sớm vừa về muộn');
ok(k(S('17:30', '00:00'), C('Tối')) === 'dai' && k(S('17:30', '23:59'), C('Tối')) === '' && /muộn hơn giờ ca 1 giờ\.$/.test(chu(S('17:30', '00:00'), C('Tối'))), 'ca Tối về nửa đêm');
ok(k(S('18:00', '22:00'), C('Chiều')) === 'ngoai_ca', 'đã báo ngoài ca thì không báo thêm dài');
ok(k(S('15:00', '23:00', { sched: { shift: 'FULL TIME CA TỐI', start: '15:00', end: '23:00' } }), C('Chiều')) === '' && k(S('06:45', '16:30', { sched: { shift: 'FULL TIME CA SÁNG', start: '06:45', end: '15:00' } }), C('Sáng')) === 'dai', 'có lịch FULL TIME: so với hợp của giờ ca và giờ lịch');
ok(k(S('15:00', '23:00'), C('Chiều'), [], FT) === '' && k(S('15:00', '23:00'), C('Tối'), [], FT) === '' && k(S('14:00', '23:30'), C('Chiều'), [], FT) === '' && k(S('06:45', '15:00'), C('Chiều'), [], FT) === '', 'giờ khớp ca FULL TIME của quán (lệch tới 60 phút), dù không có lịch: không hỏi');
ok(k(S('15:00', '23:00'), C('Chiều'), [], []) === 'dai' && k(S('13:59', '23:00'), C('Chiều'), [], FT) === 'dai' && k(S('12:30', '23:00'), C('Chiều'), [], FT) === 'dai', 'quán không có FULL TIME, hoặc lệch quá 60 phút: hỏi');
ok(k(S('12:30', '23:00', { sched: { shift: 'Chiều', start: '12:30', end: '17:30' } }), C('Chiều')) === 'dai' && k(S('12:30', '19:00', { sched: { shift: 'Chiều', start: '12:30', end: '19:00' } }), C('Chiều')) === 'dai', 'lịch ca thường không nới khung');
ok(k(S('12:30', '23:00'), C('Chiều', { start: null, end: null })) === '' && k(S('12:30', '23:00'), C('Chiều', { start: null, end: null }), [K('Tối', '17:30', '23:00')]) === 'trung', 'không biết giờ ca: chỉ xét trùng giờ');
ok(k(S('12:30', '23:00'), C('Chiều'), [K('Tối', '17:30', '23:00')]) === 'trung,dai', 'vừa trùng vừa dài: báo cả hai');
// dấu "đã xem lại"
{ const a = S('12:30', '23:00'), c = C('Chiều'), x = khoaGio(a, la(a, c)); ok(x && x === khoaGio({ ...a }, la(a, c)) && x !== khoaGio({ ...a, time_out: '22:00' }, la({ ...a, time_out: '22:00' }, c)) && x !== khoaGio(a, la(a, c, [K('Tối', '17:30', '23:00')])), 'đổi giờ hoặc có thêm điều báo thì phải xem lại'); }
ok(khoaGio(S('12:30', '17:30'), []) === '', 'không có gì lạ thì không cần dấu');

print(hong.length ? `HỎNG ${hong.length}/${n}: ${hong.join(' | ')}` : `ĐẠT ${n} ý`);
