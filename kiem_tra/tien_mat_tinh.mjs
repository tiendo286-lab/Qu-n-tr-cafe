// Bài thử hàm thuần docs/js/tien_mat_tinh.js (tệp 233). Chạy: jsc -m kiem_tra/tien_mat_tinh.mjs
import { kiemQlt, laQlt, tongQlt } from '../docs/js/tien_mat_tinh.js';
import { chia, chiaPhieu, conLai, dongMacDinh, goiYPhieu, haiCa, haiDanhSach, khoanGhi, khopTen, khongDau, laLuong, nhacNgay, nhacPhieu, noiPhieu, phieuChung, soGhi, tenGoi, trongHan } from '../docs/js/tien_mat_tinh.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const N = (o) => ({ report_id: 1, employee_id: 10, date: '2026-11-22', shift: 'Chiều', branch_id: 4, name: 'Trần Văn Bình', gio: 5, st: 'chua', tien: 0, ...o });
const P = (o) => ({ pay_report_id: 1, mkey: 'k', date: '2026-11-22', shift: 'Chiều', branch_id: 4, amount: 150000, note: 'lương bình', luong: true, da_chia: 0, dong: [], khong_phai: false, ...o });

ok(khongDau('Đặng Đình Đạt – Lương') === 'dang dinh dat – luong', 'bỏ dấu, cả chữ Đ');
ok(tenGoi('Trần Văn Bình') === 'binh' && tenGoi('Bình nvm') === 'binh' && tenGoi('Đức Bình cb') === 'binh' && tenGoi('') === '', 'tên gọi là từ cuối, bỏ đuôi nvm / cb');
ok(khopTen('lương bình', 'Trần Văn Bình') && khopTen('LƯƠNG BÌNH+AN', 'Trần Văn Bình') && khopTen('70 tiền đá , 120 lương bình tối', 'Trần Văn Bình'), 'khớp tên');
ok(!khopTen('lương bìnhh', 'Trần Văn Bình') && !khopTen('mua bình nước', 'Lê Văn Binhh') && !khopTen('', 'Trần Văn Bình') && !khopTen('lương', ''), 'không khớp nửa từ, rỗng');
ok(khopTen('lương anh khang', 'Khang Vĩnh', true) && !khopTen('lương anh khang', 'Khang Vĩnh', false) && khopTen('luong vinh', 'Khang Vĩnh', true) && !khopTen('lương an', 'Khang Vĩnh', true), 'người ngoài: khớp bất kỳ từ nào của tên');
ok(laLuong('Tiền lương của A') && laLuong('luong a') && !laLuong('số lượngg') && !laLuong('thưởng'), 'chữ lương');
ok(trongHan(N({}), P({})) && trongHan(N({}), P({ date: '2026-11-29' })) && !trongHan(N({}), P({ date: '2026-11-30' })) && !trongHan(N({}), P({ date: '2026-11-21' })), 'hạn 0 tới 7 ngày sau ca');
ok(trongHan(N({ date: '2026-11-30' }), P({ date: '2026-12-01' })), 'qua tháng');
ok(conLai(P({ da_chia: 50000 })) === 100000 && conLai(P({ da_chia: 999999 })) === 0, 'còn lại');

// gợi ý
ok(goiYPhieu(N({}), [P({ mkey: 'xa', pay_report_id: 2, date: '2026-11-24' }), P({ mkey: 'gan' })]).mkey === 'gan', 'cùng ca trước');
ok(goiYPhieu(N({}), [P({ mkey: 'xa', pay_report_id: 3, date: '2026-11-25' }), P({ mkey: 'gan', pay_report_id: 2, date: '2026-11-23' })]).mkey === 'gan', 'khác ca: ngày gần trước');
ok(goiYPhieu(N({}), [P({ mkey: 'da', note: 'mua đá cho bình' }), P({ mkey: 'luong' })]).mkey === 'luong', 'phiếu có chữ lương trước');
ok(goiYPhieu(N({}), [P({ mkey: 'q1', pay_report_id: 2, branch_id: 1, date: '2026-11-23' }), P({ mkey: 'q4', pay_report_id: 5, date: '2026-11-23' })]).mkey === 'q4', 'cùng ngày: quán của ca trước');
ok(goiYPhieu(N({}), [P({ note: 'lương an' })]) === null && goiYPhieu(N({}), [P({ da_chia: 150000 })]) === null && goiYPhieu(N({}), [P({ khong_phai: true })]) === null && goiYPhieu(N({}), []) === null && goiYPhieu(N({}), null) === null, 'không gợi ý: khác tên, đã chia hết, không phải trả ca, không có phiếu');
ok(goiYPhieu(N({}), [P({ date: '2026-11-21', pay_report_id: 9 })]) === null, 'không gợi ý phiếu trước ngày làm');

ok(haiCa('Lương bình 2 ca chiều tối') && haiCa('x 2ca') && haiCa('hai ca') && !haiCa('12 ca') && !haiCa('2 cái') && !haiCa('lương ca tối') && !haiCa('Lương khải ca tối') && haiCa('lương khải hai ca') && !haiCa('lương khải cả ngày'), 'nhận ra phiếu hai ca ("khải ca" không phải "hai ca")');
ok(nhacNgay('120 lương bình tối 20/11 , 130 sáng 21/11', '2026-11-20') && nhacNgay('lương 5/9', '2026-09-05') && !nhacNgay('lương 20/11', '2026-11-21') && !nhacNgay('lương', '2026-11-21') && !nhacNgay(null, '2026-11-21'), 'nhận ra ngày nhắc trong phiếu');
// hai ca của cùng một người: phiếu ghi ở ca nào thì để dành cho ca đó
{ const t0 = N({}), t1 = N({ report_id: 2, date: '2026-11-23', shift: 'Tối' }), t2 = N({ report_id: 3, shift: 'Tối' }), D = [t0, t1, t2];
  const p1 = P({ pay_report_id: 2, mkey: 'p1', date: '2026-11-23', shift: 'Tối' }), p2 = P({ pay_report_id: 3, mkey: 'p2', shift: 'Tối' });
  ok(goiYPhieu(t1, [p1], D).mkey === 'p1' && goiYPhieu(t0, [p1], D) === null, 'phiếu của ca hôm sau không gợi ý cho ca hôm trước');
  { const H = haiDanhSach([t0, t2], [p2], null); ok(H.khongThay === 1 && H.nguoi[0].goi_y === null && H.nguoi[0].chung.mkey === 'p2' && H.nguoi[1].goi_y.mkey === 'p2', 'danh sách: người không có phiếu riêng có lời nhắc phiếu cùng ngày'); }
  ok(goiYPhieu(t0, [p2], D) === null && phieuChung(t0, [p2]).mkey === 'p2' && phieuChung(t0, [p1]) === null && phieuChung(t0, [P({})]) === null, 'phiếu ở ca khác cùng ngày: không gợi ý ghép, chỉ nhắc có thể trả chung');
  { const so = P({ pay_report_id: 0, mkey: 'so:9', shift: null, note: 'Lương bình ca tối' }); ok(goiYPhieu(t2, [p1, so], D).mkey === 'so:9' && goiYPhieu(t0, [p2, so], D).mkey === 'so:9', 'phiếu ngoài ca được gợi ý, không bị coi là cùng ca'); }
  ok(goiYPhieu(t0, [p1, p2, P({ pay_report_id: 9, mkey: 'rieng', date: '2026-11-25' })], D).mkey === 'rieng', 'phiếu không thuộc ca nào được ưu tiên hơn phiếu của ca khác');
  ok(goiYPhieu(t0, [P({ pay_report_id: 2, mkey: 'nhac', date: '2026-11-23', note: 'lương bình chiều 22/11 và tối 23/11' })], D).mkey === 'nhac', 'phiếu hôm sau nhắc đúng ngày của ca');
  ok(goiYPhieu(t0, [p1], [t0, { ...t1, st: 'da' }]).mkey === 'p1', 'ca kia đã có tiền thì phiếu còn tiền được gợi ý');
  ok(goiYPhieu(t0, [P({ pay_report_id: 3, mkey: 'h', shift: 'Tối', note: 'Lương bình 2 ca' })], D).mkey === 'h', 'phiếu hai ca cùng ngày'); }

// dòng mặc định
const ds = [N({}), N({ employee_id: 11, name: 'Lê An' }), N({ employee_id: 12, name: 'Vũ Cường', st: 'da' }), N({ report_id: 2, shift: 'Tối' }), N({ report_id: 3, date: '2026-11-21', shift: 'Tối' }), N({ report_id: 1, employee_id: 13, name: 'Phạm Dũng' })];
ok(dongMacDinh(ds[0], P({ note: 'lương bình' }), ds).length === 1, 'một người một ca');
{ const L = dongMacDinh(ds[0], P({ note: 'lương bình + an + cường' }), ds); ok(L.length === 2 && L[1].employee_id === 11, 'thêm người cùng ca có tên trong phiếu, trừ người đã có tiền'); }
{ const L = dongMacDinh(ds[0], P({ note: 'Lương bình 2 ca chiều tối', pay_report_id: 2, shift: 'Tối' }), ds); ok(L.length === 2 && L[1].report_id === 2, 'hai ca: thêm ca khác cùng ngày, không lấy hôm trước'); }
ok(dongMacDinh(ds[0], P({ note: 'lương bình 12 ca' }), ds).length === 1 && dongMacDinh(ds[0], P({ note: 'lương bình 2 cái' }), ds).length === 1, '"12 ca", "2 cái" không phải hai ca');
ok(dongMacDinh(ds[0], P({ note: 'lương bình hai ca' }), ds).length === 2, '"hai ca"');
{ const L = dongMacDinh(ds[0], P({ note: '70 tiền đá, 120 lương bình tối 21/11, 130 lương bình chiều 22/11' }), ds); ok(L.length === 2 && L[0].report_id === 3 && L[1] === ds[0], 'phiếu nhắc thêm ngày khác của cùng người, xếp theo ngày'); }
{ const a = ds[0], b = ds[3], p = P({ note: 'lương bình 2 ca', amount: 325000 }); ok(dongMacDinh(a, p, ds).map((x) => x.shift).join() === 'Chiều,Tối' && dongMacDinh(b, p, ds).map((x) => x.shift).join() === 'Chiều,Tối', 'mở từ ca nào cũng ra cùng thứ tự (theo giờ trong ngày)'); }

// chia tiền
ok(chia(230000, [5, 5]).join() === '115000,115000', 'chia đều');
ok(chia(325000, [5, 5.5]).join() === '155000,170000', 'theo giờ, tròn nghìn, phần lẻ cho dòng đầu');
ok(chia(100001, [1, 1, 1]).reduce((a, b) => a + b, 0) === 100001 && chia(100001, [1, 1, 1]).every((x) => x > 0), 'tổng luôn đúng');
ok(chia(150000, [5.5]).join() === '150000' && chia(0, [1, 2]).join() === '0,0' && chia(500, [1, 1]).join() === '500,0' && chia(100000, []).length === 0, 'một dòng, không đồng, số nhỏ, không dòng');
ok(chia(100000, [0, 0]).join() === '50000,50000' && chia('abc', [1]).join() === '0', 'không có giờ thì chia đều; số hỏng thành 0');
for (let k = 0; k < 200; k++) { const t = (k * 7919) % 900000, g = [1 + k % 6, 5.5, 2.25]; if (chia(t, g).reduce((a, b) => a + b, 0) !== t) { ok(false, `tổng sai ${t}`); break; } }
ok(true, 'quét 200 số');

// số ghi rõ trong nội dung phiếu (Ảnh 9 anh Tiến duyệt): chỉ tin khi các số cộng lại đúng bằng số tiền phiếu
{ const so = (p) => khoanGhi(P(p)).map((x) => x.so).join(), NT = '70 tiền đá , 120 lương bình tối 20/11 , 130 lương bình sáng 21/11', P320 = P({ amount: 320000, note: NT });
  ok(so({ amount: 320000, note: NT }) === '70000,120000,130000', 'tách ba khoản, ngày 20/11 không bị coi là tiền');
  ok(so({ amount: 321000, note: NT }) === '' && so({ amount: 250000, note: NT }) === '', 'cộng lại không khớp số tiền phiếu thì không tin');
  ok(so({ amount: 140000, note: '110 k lương anh Khang  (30k âm két ca chiều)' }) === '110000,30000', '"110 k", "30k", khoản trong ngoặc');
  ok(['Lương bình 2 ca chiều tối', 'lương bình hỗ trợ x3', 'Lương Lộc 2 hôm t8', 'lương lam + khải', '', null].every((note) => so({ amount: 325000, note }) === ''), 'nội dung không có số tiền');
  ok(so({ amount: 150000, note: 'lương bình 150.000' }) === '150000' && so({ amount: 3150000, note: '3.000.000 thợ, 150,000 lương bình' }) === '3000000,150000' && so({ amount: 150000, note: 'lương bình 150000đ' }) === '150000', 'số có dấu chấm, dấu phẩy nghìn, chữ đ');
  ok(so({ amount: 240000, note: '90 đá 150 lương bình' }) === '' && so({ amount: 150000, note: 'lương bình 150 còn nợ 50' }) === '', 'hai số trong một khoản thì không tin');
  ok(so({ amount: 150000, note: 'lương bình 150, 2 ca' }) === '150000' && so({ amount: 150000, note: 'lương bình 150, t11' }) === '150000', 'số một chữ số, số dính sau chữ (2 ca, t11) không phải tiền');
  ok(so({ amount: 240000, note: '90 đá,150 lương bình' }) === '90000,150000' && so({ amount: 240000, note: '90 đá + 150 lương bình' }) === '90000,150000' && so({ amount: 240000, note: '90 đá; 150 lương bình' }) === '90000,150000', 'dấu phẩy dính liền, dấu cộng, chấm phẩy');
  const t20 = N({ report_id: 20, date: '2026-11-20', shift: 'Tối', gio: 5.5 }), s21 = N({ report_id: 21, date: '2026-11-21', shift: 'Sáng', gio: 5.5 });
  ok(soGhi(t20, P320)?.so === 120000 && soGhi(s21, P320)?.so === 130000, 'mỗi ca đúng số của ca đó');
  ok(soGhi(N({}), P320) === null && soGhi({ ...t20, shift: 'Sáng' }, P320) === null && soGhi({ ...t20, name: 'Lê An' }, P320) === null, 'khác ngày, khác ca, khác người thì không lấy');
  ok(soGhi(N({}), P({ amount: 250000, note: '150 bình + 100 an' }))?.so === 150000 && soGhi(N({ name: 'Lê An' }), P({ amount: 250000, note: '150 bình + 100 an' }))?.so === 100000, 'không ghi ngày: lấy theo tên');
  ok(soGhi(N({}), P({ amount: 250000, note: '150 bình, 100 bình' })) === null, 'hai khoản cùng tên, không rõ khoản nào thì không lấy');
  ok(soGhi(N({ name: 'Khang Vĩnh', ngoai: true }), P({ amount: 140000, note: '110 k lương anh Khang  (30k âm két ca chiều)' }))?.so === 110000, 'người ngoài');
  { const x = chiaPhieu(P320, [t20, s21]); ok(x.ghi && x.so.join() === '120000,130000', 'chia theo số ghi, phần 70.000 để lại'); }
  ok(chiaPhieu(P320, [s21]).so.join() === '130000' && chiaPhieu(P320, [s21]).ghi, 'một dòng: lấy đúng khoản của dòng đó');
  { const x = chiaPhieu(P320, [t20, N({ report_id: 22 })]); ok(!x.ghi && x.so.reduce((a, b) => a + b, 0) === 320000, 'có một dòng không có số ghi thì chia theo giờ hết'); }
  ok(!chiaPhieu(P({ amount: 240000, note: '90 đá, 150 lương bình' }), [N({}), N({ report_id: 2, shift: 'Tối' })]).ghi, 'hai ca cùng trỏ vào một khoản thì chia theo giờ');
  { const x = chiaPhieu(P({ amount: 325000, note: 'Lương bình 2 ca chiều tối' }), [N({}), N({ report_id: 2, shift: 'Tối', gio: 5.5 })]); ok(!x.ghi && x.so.join() === '155000,170000', 'không ghi số thì chia theo giờ như cũ'); }
  ok(chiaPhieu(P320, []).so.length === 0 && chiaPhieu(P320, [undefined, t20]).so.length === 2, 'không dòng, dòng không còn người'); }

// một phiếu trả chung hai ca cùng ngày (Ảnh 10: phiếu ghi ở ca Tối ngắn mà số tiền chỉ hợp lý khi tính cả ca Chiều)
{ const chieu = N({ name: 'Khang Vĩnh', ngoai: true, gio: 5 }), toi = N({ report_id: 2, name: 'Khang Vĩnh', ngoai: true, shift: 'Tối', gio: 2.5 }), D = [chieu, toi];
  const g = P({ pay_report_id: 2, mkey: 'g', shift: 'Tối', amount: 225000, note: 'Lương a Khang' }), sau = P({ pay_report_id: 9, mkey: 'sau', date: '2026-11-23', shift: 'Tối', amount: 140000, note: '110 k lương anh Khang  (30k âm két)' });
  ok(goiYPhieu(chieu, [g, sau], D).mkey === 'g' && goiYPhieu(toi, [g, sau], D).mkey === 'g', 'trả riêng ca ngắn thì 90.000đ/giờ, trả cả hai ca thì 30.000đ/giờ: gợi ý cho cả hai ca, trước phiếu hôm sau');
  ok(dongMacDinh(chieu, g, D, [g, sau]).map((x) => x.shift).join() === 'Chiều,Tối' && dongMacDinh(toi, g, D, [g, sau]).map((x) => x.shift).join() === 'Chiều,Tối', 'mở từ ca nào cũng chọn sẵn hai ca');
  ok(chiaPhieu(g, dongMacDinh(toi, g, D, [g, sau])).so.join() === '150000,75000', 'chia theo giờ');
  ok(goiYPhieu(chieu, [{ ...g, amount: 112500 }, sau], D).mkey === 'sau' && dongMacDinh(toi, { ...g, amount: 112500 }, D, [g]).length === 1, 'số tiền đã hợp lý cho riêng ca đó (45.000đ/giờ trở xuống): không gộp');
  ok(goiYPhieu(chieu, [{ ...g, amount: 149000 }], D) === null && goiYPhieu(chieu, [{ ...g, amount: 150000 }], D).mkey === 'g', 'chia cả hai ca mà dưới 20.000đ/giờ: không gộp');
  { const dai = { ...toi, gio: 5 }, q = [chieu, dai]; ok(goiYPhieu(chieu, [{ ...g, amount: 225000 }], q) === null && goiYPhieu(chieu, [{ ...g, amount: 226000 }], q).mkey === 'g', 'đúng 45.000đ/giờ chưa gộp, cao hơn mới gộp'); }
  ok(goiYPhieu(chieu, [{ ...g, note: 'trả a Khang' }, P({ pay_report_id: 0, mkey: 'ngoai', shift: null, note: 'lương a Khang' })], [chieu, { ...toi, st: 'da' }]).mkey === 'ngoai', 'ca kia đã trả rồi thì không coi là phiếu trả chung');
  ok(goiYPhieu(chieu, [{ ...g, note: 'lương a Khang hỗ trợ x3' }], D) === null && goiYPhieu(chieu, [{ ...g, note: 'lương a Khang x2' }], D) === null, 'phiếu ghi x2, x3: số cao là vì nhân, không phải hai ca');
  ok(goiYPhieu(chieu, [g, P({ pay_report_id: 1, mkey: 'rieng', amount: 150000, note: 'lương a Khang' })], D).mkey === 'rieng' && dongMacDinh(toi, g, D, [g, P({ pay_report_id: 1, mkey: 'rieng', note: 'lương a Khang' })]).length === 1, 'ca kia có phiếu riêng: không gộp');
  ok(goiYPhieu(chieu, [g], [chieu, { ...toi, st: 'da' }]).mkey === 'g' && goiYPhieu({ ...chieu, date: '2026-11-21' }, [g], [{ ...chieu, date: '2026-11-21' }, toi]) === null, 'ca kia đã trả thì phiếu còn tiền vẫn gợi ý như cũ; khác ngày thì không gộp');
  ok(dongMacDinh(toi, g, [{ ...chieu, st: 'da' }, toi], [g]).length === 1, 'ca kia đã có tiền: không chọn thêm');
  { const a = N({ name: 'Trần Văn Bình', gio: 5 }), b = N({ employee_id: 11, name: 'Lê An', gio: 5 }), c = N({ report_id: 3, shift: 'Tối', gio: 5.5 }), p = P({ amount: 230000, note: 'lương bình + an' }); ok(goiYPhieu(c, [p], [a, b, c]) === null && dongMacDinh(a, p, [a, b, c], [p]).length === 2, 'phiếu chung hai người: tính giờ của cả hai, không gộp nhầm thêm ca khác'); }
  { const H = haiDanhSach(D, [g, sau], null); ok(H.nguoi.every((n) => n.goi_y?.mkey === 'g') && H.phieu.map((p) => p.mkey).join() === 'sau' && H.khongThay === 0, 'danh sách: hai ca chung một phiếu, phiếu hôm sau thành phiếu chưa có người'); } }
// chỗ ghi của phiếu
ok(noiPhieu(N({}), P({})) === 'cùng ca' && noiPhieu(N({}), P({ pay_report_id: 2, shift: 'Tối', branch: 'LL' })) === 'ca Tối cùng ngày' && noiPhieu(N({}), P({ pay_report_id: 2, shift: 'Tối', branch_id: 2, branch: 'ĐK' })) === 'ca Tối cùng ngày ở ĐK', 'cùng ca, ca khác cùng ngày');
ok(noiPhieu(N({}), P({ pay_report_id: 2, date: '2026-11-23', shift: 'Tối', branch: 'LL' })) === '23/11 ca Tối LL' && noiPhieu(N({}), P({ pay_report_id: 0, shift: null, branch: 'LHP' })) === '22/11 ngoài ca LHP', 'hôm khác, ngoài ca');
// lời nhắc cạnh phiếu lương chưa có người (Ảnh 10)
{ const L = [N({ report_id: 5, employee_id: 21, name: 'Trần Văn Bình', date: '2026-11-07', shift: 'Tối' }), N({ report_id: 6, employee_id: 22, name: 'Lê An nvm', date: '2026-11-20', shift: 'Tối' }), N({ report_id: 7, employee_id: 23, name: 'Khang Vĩnh', ngoai: true, date: '2026-11-28', shift: 'Chiều' })];
  const Q = (o) => P({ pay_report_id: 99, date: '2026-11-07', shift: 'Tối', branch: 'LL', note: 'x', ...o });
  ok(nhacPhieu(Q({ note: 'Lương Bình' }), L) === 'trong ca không có tên Bình', 'phiếu ghi tên người không có trong ca');
  ok(nhacPhieu(Q({ pay_report_id: 6, date: '2026-11-20', branch: 'ĐK', note: 'Lương nv hỗ trợ' }), L) === 'tối đó An làm ở ĐK', 'phiếu không ghi tên, ca đó có người chưa trả');
  ok(nhacPhieu(Q({ pay_report_id: 5, note: 'Lương Bình' }), [{ ...L[0], st: 'da' }]) === '' && nhacPhieu(Q({ note: 'Lương Bình' }), [L[0], { ...L[0], report_id: 8, shift: 'Chiều' }]) === 'trong ca không có tên Bình', 'người có trong ca thì không nhắc thiếu tên; làm nhiều ca chỉ nhắc một lần');
  ok(nhacPhieu(Q({ note: 'lương Khang Vĩnh' }), L) === 'trong ca không có tên Khang Vĩnh', 'người ngoài ghi đủ tên');
  ok(nhacPhieu(Q({ note: 'lương bác nào đó' }), L) === '' && nhacPhieu(Q({ note: '' }), []) === '' && nhacPhieu(Q({ note: 'lương bình' }), null) === '', 'không biết ai thì không nhắc');
  ok(nhacPhieu(Q({ pay_report_id: 6, note: 'Lương Bình' }), L) === 'trong ca không có tên Bình', 'phiếu ghi rõ tên: nhắc theo tên trước');
  ok(nhacPhieu(Q({ pay_report_id: 6, note: 'Lương nv' }), [{ ...L[1], st: 'da' }]) === '', 'người trong ca đã có tiền: không nhắc');
  ok(nhacPhieu(Q({ pay_report_id: 6, date: '2026-11-20', branch: 'ĐK', note: 'Lương nv' }), [L[1], { ...L[0], report_id: 6 }]) === 'tối đó An, Bình làm ở ĐK', 'hai người trong ca');
  { const an = L[1], binh = { ...L[0], report_id: 6, date: '2026-11-20' }, q = Q({ pay_report_id: 6, date: '2026-11-20', branch: 'ĐK', note: 'Lương nv' }), rieng = Q({ pay_report_id: 6, mkey: 'r', date: '2026-11-20', note: 'lương an' }); ok(nhacPhieu(q, [an, binh], [q, rieng]) === 'tối đó Bình làm ở ĐK' && nhacPhieu(q, [an], [q, rieng]) === '', 'người đã có phiếu gợi ý riêng thì không nêu'); }
  ok(nhacPhieu(Q({ pay_report_id: 0, shift: null, note: 'Lương Bình' }), L) === 'không thấy ca nào của Bình trong 7 ngày trước', 'phiếu ngoài ca'); }

// hai danh sách
{ const ng = [N({}), N({ employee_id: 11, name: 'Lê An', report_id: 7, branch_id: 1 }), N({ employee_id: 12, name: 'Vũ Cường', st: 'da' }), N({ employee_id: 14, name: 'Hồ Hải', st: 'hrm' }), N({ employee_id: 15, name: 'Đinh Khoa', st: 'doi' })];
  const ph = [P({}), P({ mkey: 'la', note: 'lương bác nào đó' }), P({ mkey: 'kp', note: 'lương kế toán', khong_phai: true }), P({ mkey: 'het', note: 'lương x', da_chia: 150000 }), P({ mkey: 'ten', note: 'trả an', luong: false, branch_id: 1 }), P({ mkey: 'do', note: 'lương khoa', da_chia: 50000 })];
  const x = haiDanhSach(ng, ph, null);
  ok(x.nguoi.length === 3 && x.nguoi[0].goi_y.mkey === 'k' && x.nguoi[2].goi_y.mkey === 'do', 'người: chưa ghép + phiếu đã đổi, kèm gợi ý');
  ok(x.phieu.length === 1 && x.phieu[0].mkey === 'la', 'phiếu: có chữ lương, chưa chia, không ai được gợi ý, không phải "không phải trả ca"');
  ok(x.khongThay === 0 && haiDanhSach(ng, [], null).khongThay === 3, 'đếm người không thấy phiếu');
  const y = haiDanhSach(ng, ph, 1); ok(y.nguoi.length === 1 && y.nguoi[0].employee_id === 11 && y.nguoi[0].goi_y?.mkey === 'ten' && y.phieu.length === 0, 'lọc một quán; gợi ý vẫn thấy phiếu');
  ok(haiDanhSach(null, null, null).nguoi.length === 0, 'rỗng'); }


// tệp 367: Quản lý tổng trả ngoài
{ const Q = [{ id: 1, ngay: '2026-12-03', amount: 240000, dong: [{ branch_id: 1, branch: 'LHP', amount: 75000 }, { branch_id: 1, branch: 'LHP', amount: 165000 }] },
             { id: 2, ngay: '2026-12-04', amount: 330000, dong: [{ branch_id: 4, branch: 'LL', amount: 165000 }, { branch_id: 1, branch: 'LHP', amount: 165000 }] }];
  const t = tongQlt(Q, null); ok(t.tong === 570000 && t.ca === 4 && t.lan.length === 2 && t.theoQuan.find((x) => x.branch === 'LHP').tong === 405000, 'tổng Quản lý tổng đã ứng, theo quán');
  const l = tongQlt(Q, 4); ok(l.tong === 165000 && l.ca === 1 && l.lan.length === 1 && l.lan[0].id === 2, 'lọc một quán: chỉ dòng của quán đó');
  ok(tongQlt(null, null).tong === 0 && tongQlt([], 1).lan.length === 0, 'rỗng');
  ok(laQlt({ pay_report_id: -1 }) && laQlt({ pay_report_id: '-1' }) && !laQlt({ pay_report_id: 0 }) && !laQlt(null), 'nhận dòng Quản lý tổng');
  const ds = [{ name: 'A', date: '2026-12-02', so: 75000 }, { name: 'A', date: '2026-12-02', so: 165000 }], g = { anh: 'qlt/x.jpg', ngay: '2026-12-03', amount: 240000, ds, hom: '2026-12-30' };
  ok(kiemQlt(g) === '', 'đủ thì lưu được');
  ok(kiemQlt({ ...g, anh: '' }).startsWith('Tải ảnh') && kiemQlt({ ...g, ngay: '' }).startsWith('Chọn ngày') && kiemQlt({ ...g, ngay: '2026-12-31' }).includes('sau hôm nay'), 'ảnh, ngày bắt buộc; không sau hôm nay');
  ok(kiemQlt({ ...g, amount: 0 }).startsWith('Ghi số tiền') && kiemQlt({ ...g, ds: [] }).startsWith('Chọn ít nhất') && kiemQlt({ ...g, ds: [{ ...ds[0], so: 0 }, ds[1]] }).includes('cho A'), 'số tiền, ca, từng dòng');
  ok(kiemQlt({ ...g, ngay: '2026-12-01' }).includes('trước ngày làm của A') && kiemQlt({ ...g, amount: 250000 }).startsWith('Phải chia đủ đúng'), 'ngày trước ca; chia lệch'); }

print(hong.length ? `HỎNG ${hong.length}/${n}: ${hong.join(' | ')}` : `ĐẠT ${n} ý`);
