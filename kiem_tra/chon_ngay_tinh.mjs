// Bài thử hàm thuần docs/js/chon_ngay_tinh.js (thanh chọn ngày của Duyệt theo buổi). Chạy: jsc -m kiem_tra/chon_ngay_tinh.mjs
import { caCua, gan, gomCa, ngayCho, ngayCua, oLich, thangKhac, thuNgay, vaoCa } from '../docs/js/chon_ngay_tinh.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const R = (id, date, shift, branch_id, o = {}) => ({ id, date, shift, branch_id, ...o });
const T = (id, date, shift, branch_id, st, d = 0) => ({ id, date, shift, branch_id, st, do: d });
const bang = (x) => JSON.stringify(x);

// ---- gộp trạng thái một ca
const D = '2026-11-30';
const M = gomCa({
  cho: [R(1, D, 'Chiều', 1), R(2, D, 'Chiều', 2), R(3, D, 'Tối', 1), R(9, '2026-10-31', 'Tối', 2)],
  xong: [R(4, D, 'Sáng', 1), R(5, '2026-11-28', 'Tối', 1)],
  thang: [T(1, D, 'Chiều', 1, 'chua_phan_loai'), T(2, D, 'Chiều', 2, 'cho_duyet'), T(3, D, 'Tối', 1, 'lech', 2), T(4, D, 'Sáng', 1, 'da_duyet'), T(6, D, 'Sáng', 2, 'khong_can'),
    T(5, '2026-11-28', 'Tối', 1, 'da_duyet'), T(7, '2026-11-27', 'Sáng', 1, 'khong_can'), T(8, '2026-11-26', 'Sáng', 1, 'khong_can', 1)],
  ngay: null, cs: null });
ok(bang(caCua(M, D, 'Chiều')) === '{"c":"c","n":2}', `hai ca chờ ${bang(caCua(M, D, 'Chiều'))}`);
ok(bang(caCua(M, D, 'Tối')) === '{"c":"d","n":1}', `chờ + giờ sai = đỏ, vẫn đếm ${bang(caCua(M, D, 'Tối'))}`);
ok(bang(caCua(M, D, 'Sáng')) === '{"c":"x","n":0}', 'một quán xong + một quán không ai nghỉ = xong');
ok(bang(caCua(M, '2026-11-27', 'Sáng')) === '{"c":"k","n":0}', 'không ai nghỉ');
ok(bang(caCua(M, '2026-11-26', 'Sáng')) === '{"c":"d","n":0}', 'không chờ nhưng giờ sai vẫn đỏ');
ok(bang(caCua(M, '2026-11-25', 'Sáng')) === '{"c":"t","n":0}', 'chưa chốt');
ok(bang(caCua(M, '2026-10-31', 'Tối')) === '{"c":"c","n":1}', 'ca chờ của tháng khác (không có trong thang)');

// ---- lọc quán
const M1 = gomCa({ cho: [R(1, D, 'Chiều', 1), R(2, D, 'Chiều', 2)], xong: [R(4, D, 'Sáng', 1)], thang: [T(6, D, 'Sáng', 2, 'khong_can'), T(1, D, 'Chiều', 1, 'cho_duyet'), T(2, D, 'Chiều', 2, 'cho_duyet')], ngay: null, cs: 2 });
ok(bang(caCua(M1, D, 'Chiều')) === '{"c":"c","n":1}' && bang(caCua(M1, D, 'Sáng')) === '{"c":"k","n":0}', 'chọn quán: chỉ tính quán đó');
const M1n = gomCa({ cho: [], xong: [], thang: [], ngay: { date: D, ros: [{ report_id: 4, shift: 'Sáng', branch_id: 1 }, { report_id: 6, shift: 'Tối', branch_id: 2 }], gio: [] }, cs: 2 });
ok(caCua(M1n, D, 'Sáng').c === 't' && caCua(M1n, D, 'Tối').c === 'k', 'lọc quán cả ở lịch của ngày');

// ---- vừa duyệt xong: thang còn ghi chờ
const M2 = gomCa({ cho: [], xong: [R(1, D, 'Chiều', 1)], thang: [T(1, D, 'Chiều', 1, 'cho_duyet'), T(2, D, 'Tối', 1, 'lech')], ngay: null, cs: null });
ok(bang(caCua(M2, D, 'Chiều')) === '{"c":"x","n":0}', 'thang cũ ghi chờ, đã nằm trong xong → xong');
ok(bang(caCua(M2, D, 'Tối')) === '{"c":"k","n":0}', 'thang cũ ghi chờ, không còn chờ, không ở xong → không ai nghỉ');
// ---- vừa duyệt: thang cũ ghi có giờ sai nhưng ca đã duyệt xong
const M2b = gomCa({ cho: [], xong: [R(1, D, 'Chiều', 1)], thang: [T(1, D, 'Chiều', 1, 'cho_duyet', 1)], ngay: null, cs: null });
ok(caCua(M2b, D, 'Chiều').c === 'x', 'ca đã duyệt xong không đỏ theo số cũ');

// ---- ngày đang xem: giờ sai theo số mới
const ros = [{ report_id: 1, shift: 'Chiều', branch_id: 1 }, { report_id: 2, shift: 'Tối', branch_id: 1 }];
const M3 = gomCa({ cho: [R(1, D, 'Chiều', 1), R(2, D, 'Tối', 1)], xong: [], thang: [T(1, D, 'Chiều', 1, 'cho_duyet', 1), T(2, D, 'Tối', 1, 'cho_duyet', 0)], ngay: { date: D, ros, gio: [{ report_id: 2 }] }, cs: null });
ok(caCua(M3, D, 'Chiều').c === 'c', 'vừa sửa giờ xong → hết đỏ, không chờ đọc lại tháng');
ok(caCua(M3, D, 'Tối').c === 'd', 'ca chờ có giờ sai mới phát sinh → đỏ ngay');
// ca không chờ: máy chủ liệt kê giờ sai cả ca đã đối soát xong (app_gio_buoi), chỉ đỏ khi tháng cũng tính là sai (app_cv_thang bỏ ca đã đối soát / đã duyệt)
const khong = (d, gio) => caCua(gomCa({ cho: [], xong: [], thang: d == null ? null : [T(1, D, 'Chiều', 1, 'khong_can', d)], ngay: { date: D, ros: [ros[0]], gio: gio ? [{ report_id: 1 }] : [] }, cs: null }), D, 'Chiều').c;
ok(khong(0, true) === 'k' && khong(1, true) === 'd' && khong(1, false) === 'k' && khong(null, true) === 'k', 'ca không chờ: đỏ chỉ khi cả hai nguồn cùng báo sai');
// máy chủ vẫn liệt kê giờ sai của ca ĐÃ DUYỆT (app_gio_buoi): không đỏ, như Tổng quan
const M3b = gomCa({ cho: [], xong: [R(2, D, 'Tối', 1)], thang: [T(2, D, 'Tối', 1, 'da_duyet', 0)], ngay: { date: D, ros, gio: [{ report_id: 2 }] }, cs: null });
ok(caCua(M3b, D, 'Tối').c === 'x', 'ca đã duyệt xong không đỏ dù máy chủ còn liệt kê giờ sai');
const M4 = gomCa({ cho: [], xong: [], thang: null, ngay: { date: D, ros, gio: [] }, cs: null });
ok(caCua(M4, D, 'Chiều').c === 'k' && caCua(M4, D, 'Sáng').c === 't', 'chưa đọc tháng: có phiếu = không ai nghỉ, không phiếu = chưa chốt');
ok(gomCa({ cho: null, xong: null, thang: null, ngay: null, cs: null }).size === 0, 'không có gì thì rỗng, không lỗi');
ok(gomCa({ cho: [R(1, D, 'Chiều', 1), R(1, D, 'Chiều', 1)], xong: [], thang: [], ngay: null, cs: null }).get(`${D}|Chiều`).n === 1, 'một ca chỉ đếm một lần');
ok(gomCa({ cho: [], xong: [], thang: null, ngay: { date: D, ros: null, gio: [] }, cs: null }).size === 0, 'không đọc được lịch ngày (null) thì không lỗi');
ok(gomCa({ cho: [R(1, D, 'FULL TIME', 1)], xong: [], thang: [], ngay: null, cs: null }).size === 0, 'ca không phải Sáng / Chiều / Tối không lên thanh');

// ---- gộp ngày
ok(bang(ngayCua(M, D)) === '{"c":"d","n":3}', `ngày: màu nặng nhất + tổng ca chờ ${bang(ngayCua(M, D))}`);
ok(bang(ngayCua(M, '2026-11-28')) === '{"c":"x","n":0}' && ngayCua(M, '2026-11-27').c === 'k' && ngayCua(M, '2026-11-01').c === 't', 'ngày xong / không ai nghỉ / chưa chốt');
const M5 = gomCa({ cho: [R(1, D, 'Tối', 1)], xong: [R(2, D, 'Sáng', 1)], thang: [], ngay: null, cs: null });
ok(ngayCua(M5, D).c === 'c', 'còn chờ nặng hơn đã xong');

// ---- ngày chờ, trước / sau
const M6 = gomCa({ cho: [R(1, '2026-11-29', 'Tối', 1), R(2, '2026-10-31', 'Tối', 1), R(3, D, 'Sáng', 1), R(4, D, 'Tối', 1)], xong: [R(5, '2026-11-15', 'Sáng', 1)], thang: [], ngay: null, cs: null });
ok(bang(ngayCho(M6)) === '["2026-10-31","2026-11-29","2026-11-30"]', 'ngày còn chờ xếp tăng dần, không lặp');
ok(bang(gan(M6, '2026-11-29')) === '{"truoc":"2026-10-31","sau":"2026-11-30"}', 'trước / sau khi đang ở ngày chờ');
ok(bang(gan(M6, '2026-11-15')) === '{"truoc":"2026-10-31","sau":"2026-11-29"}', 'đang ở ngày không chờ: nhảy tới ngày chờ gần nhất hai phía');
ok(gan(M6, '2026-10-31').truoc === '' && gan(M6, D).sau === '', 'hai đầu thì rỗng');
ok(gan(M6, '').sau === '2026-10-31' && gan(M6, '').truoc === '', 'chưa có ngày đang xem');

// ---- vào ca nào của ngày
ok(vaoCa(M6, D, 'Chiều') === 'Sáng', 'ca chờ đầu tiên của ngày');
ok(vaoCa(M6, '2026-11-29', 'Sáng') === 'Tối', 'chỉ ca Tối chờ');
ok(vaoCa(M6, '2026-11-15', 'Sáng') === 'Sáng' && vaoCa(M6, '2026-11-15', 'Tối') === 'Sáng', 'không chờ: giữ ca đang xem nếu có phiếu, không thì ca có phiếu');
ok(vaoCa(M6, '2026-11-02', 'Tối') === 'Tối' && vaoCa(M6, '2026-11-02', '') === 'Sáng', 'chưa chốt ca nào: giữ ca đang xem, chưa có thì Sáng');

// ---- tháng khác
ok(bang(thangKhac(M6, '2026-11')) === '[["2026-10",1]]' && bang(thangKhac(M6, '2026-10')) === '[["2026-11",3]]', 'tháng khác còn bao nhiêu ca chờ');
ok(bang(thangKhac(M6, '2026-09')) === '[["2026-10",1],["2026-11",3]]', 'nhiều tháng thì xếp theo tháng');

// ---- lịch
ok(bang(oLich('2026-11')) === '{"dau":6,"cuoi":30}', '11/2026 bắt đầu Chủ nhật');
ok(bang(oLich('2026-02')) === '{"dau":6,"cuoi":28}' && bang(oLich('2028-02')) === '{"dau":1,"cuoi":29}', 'tháng 2, năm nhuận');
ok(bang(oLich('2027-03')) === '{"dau":0,"cuoi":31}', 'tháng bắt đầu Thứ 2 thì không ô trống');
ok(thuNgay('2026-11-30', '2026-11-30') === 'T2, 30/11' && thuNgay('2026-11-01', '2026-11-30') === 'CN, 1/11', 'tên ngày');
ok(thuNgay('2026-12-31', '2027-01-02') === 'T5, 31/12/2026', 'khác năm thì ghi năm');
ok(thuNgay('', '2026-11-30') === 'Chọn ngày', 'chưa có ngày');

// ---- các chỗ thử đột biến từng lọt
ok(caCua(gomCa({ cho: [R(1, D, 'Chiều', 1)], xong: [R(1, D, 'Chiều', 1)], thang: [T(1, D, 'Chiều', 1, 'lech', 1)], ngay: null, cs: null }), D, 'Chiều').c === 'd', 'ca vừa quay lại chờ (danh sách đã duyệt chưa kịp bỏ): vẫn tính là chờ, có giờ sai thì đỏ');
ok(caCua(gomCa({ cho: [], xong: [], thang: [T(1, '2026-10-05', 'Tối', 1, 'da_duyet')], ngay: null, cs: null }), '2026-10-05', 'Tối').c === 'x', 'tháng khác: đã duyệt theo app_cv_thang');
const M7 = gomCa({ cho: [R(1, '2026-11-03', 'Tối', 1), R(2, '2026-11-09', 'Tối', 1), R(3, '2026-11-20', 'Tối', 1)], xong: [R(4, '2026-11-20', 'Sáng', 1), R(5, '2026-11-21', 'Sáng', 1), R(6, '2026-11-21', 'Tối', 1), R(7, '2026-09-01', 'Sáng', 1)], thang: [], ngay: null, cs: null });
ok(gan(M7, '2026-11-20').truoc === '2026-11-09', 'ngày chờ GẦN NHẤT trước đó');
ok(vaoCa(M7, '2026-11-20', 'Sáng') === 'Tối', 'ca đang xem đã xong, ca khác còn chờ → vào ca chờ');
ok(vaoCa(M7, '2026-11-21', 'Tối') === 'Tối', 'không ca nào chờ → giữ ca đang xem dù không phải ca đầu');
ok(bang(thangKhac(M7, '2026-10')) === '[["2026-11",3]]', 'tháng không còn ca chờ thì không nhắc');

print(hong.length ? `HỎNG ${hong.length}/${n}:\n- ${hong.join('\n- ')}` : `ĐẠT ${n}/${n}`);
if (hong.length) throw new Error('hỏng');
