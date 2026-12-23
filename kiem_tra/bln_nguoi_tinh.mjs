// Bài thử hàm thuần docs/js/bln_nguoi_tinh.js (Chốt lương theo ngày — thẻ Theo nhân viên, mỗi lần một người, phần việc 13).
// Mã, tên, số tiền đều giả. Chạy: node kiem_tra/bln_nguoi_tinh.mjs
import './_dem_jsc.js';   // jsc không có console / process
import { dsNguoi, motNguoi, ngayDoc, quetThang } from '../docs/js/bln_nguoi_tinh.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const J = (x) => JSON.stringify(x);
const eq = (a, b, m) => ok(J(a) === J(b), `${m} — được ${J(a)}, mong ${J(b)}`);
const D = (i) => `2026-12-0${i}`;
const DS = [1, 2, 3, 4, 5, 6, 7].map(D), HOM = D(5);

// dòng như bangLuongNgay trả về (mặc định: ca Sáng LHP, hai bên khớp)
const W0 = (o = {}) => ({ in: '06:45', out: '12:30', gio: 5.75, luong: 115000, muc: 20000, phat: 0, cong: 0, tru: 0, ...o });
const H0 = (o = {}) => ({ cs: 'LHP', ten: 'Ca Sáng', vao: '06:44', ra: '12:31', gio: 5.75, luong: 115000, phat: 0, pc: 0, cong: 0, tru: 0, tu: 0, qi: 0, qo: 0, ...o });
const R = (o = {}) => ({ e: 901, code: '901', name: 'Nhân viên Một', d: D(1), cs: 'LHP', ca: 'Sáng', kieu: 'lam', r: 501, nhan: [], hrmVi: '', lech: [], lechP: [], ghi: [], items: [], web: W0(), hrm: H0(), tt: 'khop', ...o });
const PHAT_TU = 'HRM tự phạt 200.000đ (ca có lịch không chấm công)';
const ROWS = [
  R({ d: D(1) }), R({ d: D(2) }), R({ d: D(3) }),                                                              // 901: không còn việc
  R({ e: 902, code: '902', name: 'Nhân viên Hai', d: D(2), hrm: H0({ phat: 200000 }) }),                         // 902: HRM đổi sau chốt (đỏ)
  R({ e: 906, code: '906', name: 'Nhân viên Sáu', d: D(2), cs: 'ĐK', hrm: H0({ cs: 'ĐK', phat: 200000 }) }),     // 906: lệch nhưng máy đang sửa (không đỏ)
  R({ e: 903, code: '903', name: 'Nhân viên Ba', d: D(3), lech: [PHAT_TU], hrm: H0({ phat: 200000, tu: 200000 }), tt: 'lech' }),   // 903: cam (ngày sẵn sàng)
  R({ e: 904, code: '904', name: 'Nhân viên Bốn', d: D(3), cs: 'HS', hrm: H0({ cs: 'HS' }) }),                   // 904: tím (việc máy sau khi chốt)
  R({ e: 905, code: '905', name: 'Nhân viên Năm', d: D(4), lech: [PHAT_TU], hrm: H0({ phat: 200000, tu: 200000 }), tt: 'lech' }),   // 905: lệch ở ngày chờ file → chưa tính
  R({ e: 907, code: '907', name: 'Nhân viên Bảy', d: D(1), nhan: ['ft'], web: W0({ luong: null }), hrm: H0({ luong: 3000000 }) }),   // 907: lương tháng
  R({ e: 908, code: '908', name: 'Nhân viên Tám', d: D(3), cs: 'LL', web: W0({ luong: 100000, cong: 20000, tru: 5000, phat: 10000 }),   // 908: thực nhận + tiền ăn thông ca
    items: [{ k: 'tc:8', loai: 'tc', cot: 'cong', tien: 12500, trang: 'co' }],
    hrm: H0({ cs: 'LL', luong: 100000, cong: 20000, tru: 5000, phat: 10000, phieuDs: [{ tru: false, tien: 12500, ten: '', ghi: 'thông ca', khop: 'khớp phiếu thông ca của web' }] }) }),
  R({ e: 909, code: '909', name: 'Nhân viên Chín', d: D(1), cs: 'HS', hrm: H0({ cs: 'HS' }) }),                  // 909: ngày đã chốt, sổ máy còn việc chờ
  R({ e: 910, code: '910', name: 'Nhân viên Mười', d: D(3), web: W0({ cong: 50000 }),                            // 910: khoản ngoài ca gắn vào dòng ca
    items: [{ k: 'kt:41', loai: 'tay_c', cot: 'cong', tien: 50000, trang: 'chua', tay: true, lyDo: 'thưởng' }] }),
];
const BB = (rows) => { const ngay = {}; for (const r of rows) (ngay[r.d] ||= { d: r.d, rows: [] }).rows.push(r); return { coL: true, coTien: true, ngay }; };
const B = BB(ROWS);
const CHOT = { luc: '2026-12-02 22:00:00', boi: 'Chủ', nguon: 'nut' };
const M0 = (d, o = {}) => ({ d, buoi: 3, chua_duyet: 0, chot: null, mo: null, trang: null, do_n: 0, may: { tong: 0, cho: 0, xong: 0, loi: 0 }, dong_ls: [], file_moi: false, ...o });
const TT = [M0(D(1), { chot: CHOT, trang: 'khop', file_moi: true }), M0(D(2), { chot: CHOT, trang: 'doi', do_n: 1, dong_ls: ['902||LHP|Sáng|lam'], file_moi: true }),
  M0(D(3), { file_moi: true }), M0(D(4)), M0(D(5)), M0(D(6)), M0(D(7))];
const V0 = { viec: [], bo: [], khop: [] };
const V3 = { viec: [{ k: 'x2:71', d: D(3), e: 904, ma: '904', ten: 'Nhân viên Bốn', cs: 'HS', ca: 'Sáng', loai: 'cong', nguon: 'x2', tien: 99000 }], bo: [], khop: [] };
const CX = (d) => ({ d, duyet: new Set(), boTich: new Set(), V: d === D(3) ? V3 : V0 });
// sổ của ngày 02/12 đã chốt: số lúc chốt (đích khớp HRM lúc đó), lịch sử (902 đỏ ngày 03/12), sổ máy (906 máy đã gỡ lịch, chờ file)
const so2 = (e, cs, o = {}) => ({ dong: `${e}||${cs}|Sáng|lam`, emp: e, ma: String(e), cs, ca: 'Sáng', kieu: 'lam', web: { gio: 5.75, luong: 115000, cong: 0, tru: 0, phat: 0, tc: 0 },
  hrm: { gio: 5.75, luong: 115000, cong: 0, tru: 0, phat: 0, tc: 0, vao: '06:44', ra: '12:31', tu: 0 }, dich: { gio: 5.75, cong: 0, tru: 0, phat: 0, tc: 0 }, cach: 'khop', viec: [], cho: false, ...o });
const GO88 = { id: 7, k: 'go:88', loai: 'lich', nguon: 'go', emp: 906, ma: '906', ngay: D(2), ca: 'Sáng', cs: 'ĐK', tien: 200000, trang: 'da_lam' };
const DOC2 = { so: [so2(901, 'LHP'), so2(902, 'LHP'), so2(906, 'ĐK', { viec: ['go:88'] })],
  ls: [{ id: 1, luc: '2026-12-02 22:00:00', loai: 'chot', boi_ten: 'Chủ' }, { id: 2, luc: '2026-12-03 08:40:00', loai: 'doi', dong: '902||LHP|Sáng|lam', so: { gio: 5.75, luong: 115000, cong: 0, tru: 0, phat: 200000, tc: 0 }, ghi: 'HRM phạt' }],
  may: [GO88] };
const LS = new Map([[D(2), DOC2]]);
const SO = [{ id: 3, k: 'x2:5', loai: 'cong', nguon: 'x2', emp: 909, ma: '909', ngay: D(1), ca: 'Sáng', cs: 'HS', tien: 99000, trang: 'cho' }, GO88,
  { id: 9, k: 'kh:41', loai: 'cong', nguon: 'kh', emp: 910, ma: '910', ngay: D(3), cs: 'LHP', tien: 50000, trang: 'cho' }];
const KHOAN = [{ id: 41, e: 910, d: D(3), cs: 'LHP', cong: true, tien: 50000, ly_do: 'thưởng' }];
const KH = [{ id: 41, e: 910, d: D(3), cs: 'LHP', cong: true, tien: 50000, nd: 'thưởng (910 – Nhân viên Mười)', trang: 'may', vi: '', viec: 'cho', luc: null, loi: null }];
const goc = (o = {}) => ({ B, ctx: CX, tt: TT, ls: LS, coFile: true, ds: DS, so: SO, homNay: HOM, khoan: KHOAN, kh: KH, ...o });
const mot = (g, o = {}) => motNguoi({ ...goc(o), g });
const o = (p, d) => p.dai.find((x) => x.d === d);

// ---- P1. danh sách người: người còn việc lên trước (đỏ / cam / tím), sau đó xếp theo mã
const ds1 = dsNguoi(goc());
eq(ds1.map((p) => p.ma), ['902', '903', '904', '906', '909', '901', '905', '907', '908', '910'], 'P1a. người còn việc xếp trước, rồi theo mã');
eq(Object.fromEntries(ds1.map((p) => [p.ma, p.viec])), { 902: 'do', 903: 'cam', 904: 'tim', 906: 'tim', 909: 'tim', 901: '', 905: '', 907: '', 908: '', 910: '' }, 'P1b. màu việc của từng người');
ok(ds1.indexOf(ds1.find((p) => p.ma === '903')) < ds1.indexOf(ds1.find((p) => p.ma === '901')), 'P1c. người có dòng cam (903) đứng trước người không còn việc (901) dù mã lớn hơn');
const ds0 = dsNguoi(goc({ ls: new Map() }));   // chưa nạp sổ ngày nào: ngày 🔴 có dòng của người trong dong_ls → vẫn đỏ; máy còn việc (sổ tháng) → tím
eq(Object.fromEntries(ds0.filter((p) => p.viec).map((p) => [p.ma, p.viec])), { 902: 'do', 903: 'cam', 904: 'tim', 906: 'tim', 909: 'tim' }, 'P1d. chưa nạp sổ ngày: đỏ theo dong_ls của ngày 🔴, tím theo sổ máy tháng');
ok(ds1.every((p) => p.g && p.ten) && ds1.find((p) => p.ma === '902').e === 902, 'P1e. mỗi người có khoá nhóm, tên, mã số');

// ---- P2. Ngày đã chốt x / y (y = ngày có dòng tới hôm nay, x = ngày đã chốt) + còn ngày nào
eq(mot('901').chot, { x: 2, y: 3, con: [D(3)] }, 'P2a. 901: chốt 2 / 3 ngày, còn 03/12');
eq(mot('905').chot, { x: 0, y: 1, con: [D(4)] }, 'P2b. 905: chốt 0 / 1');

// ---- P3. dải ngày: không có ca → "—", sau hôm nay → "sau"; ngày chốt khớp ✓; chưa chốt trắng; đỏ có "sửa"
eq(mot('901').dai.map((x) => x.o), ['khop', 'khop', 'trang', '—', '—', 'sau', 'sau'], 'P3a. 901: dải 7 ngày');
eq(o(mot('902'), D(2)), { d: D(2), o: 'do', sua: true }, 'P3b. 902: ngày 02/12 đỏ, có lịch sử HRM đổi → "sửa"');
eq(o(mot('906'), D(2)).o, 'tim', 'P3c. 906: lệch mà máy đang sửa (việc đã làm, chờ file) → tím, không đỏ');
eq(o(mot('905'), D(4)).o, 'trang', 'P3d. 905: ngày chờ file HRM → trắng, chưa tính là cam');
eq(mot('905').viec, [], 'P3e. 905: ngày chưa sẵn sàng → không có trong Còn việc');
eq(o(mot('903'), D(3)).o, 'cam', 'P3f. 903: ngày sẵn sàng còn chỗ chưa chọn → cam');
eq(o(mot('909'), D(1)).o, 'tim', 'P3g. 909: ngày đã chốt, sổ máy còn việc chờ → tím');

// ---- P4. bảng tháng: Thực nhận = Lương + Cộng − Trừ − Phạt, tiền ăn thông ca cột riêng (không vào Cộng, không vào Thực nhận)
const p8 = mot('908');
eq([p8.thang.web.luong, p8.thang.web.cong, p8.thang.web.tru, p8.thang.web.phat, p8.thang.web.tc, p8.thang.web.thuc], [100000, 7500, 5000, 10000, 12500, 92500], 'P4a. 908 web: lương · cộng (bỏ thông ca) · trừ · phạt · thông ca · thực nhận');
eq([p8.thang.hrm.cong, p8.thang.hrm.tc, p8.thang.hrm.thuc], [7500, 12500, 92500], 'P4b. 908 HRM: cộng bỏ phiếu thông ca, thông ca riêng, thực nhận');
eq([p8.thang.chenh.thuc, p8.thang.chenh.tc], [0, 0], 'P4c. 908 chênh thực nhận / thông ca = 0');
eq([p8.thang.web.ca, p8.thang.web.gio, p8.thang.hrm.ca, p8.thang.hrm.gio], [1, 5.75, 1, 5.75], 'P4d. 908 số ca, giờ hai bên');
const p10 = mot('910');
eq([p10.ca.length, p10.ca[0].luong, p10.ca[0].hrm, p10.thang.web.thuc, p10.thang.hrm.thuc], [1, 115000, 115000, 165000, 115000], 'P4e. 910: dòng ca không gồm khoản, khoản vào tổng tháng');
eq(p10.khoan.map((k) => [k.id, k.cong, k.tien, k.ly_do, k.o.chu]), [[41, true, 50000, 'thưởng', 'máy sẽ lập ở lượt kế tiếp']], 'P4f. 910: khoản ngoài ca ở cuối bảng, kèm trạng thái trên HRM');
eq(o(p10, D(3)).o, 'trang', 'P4g. 910: việc máy của khoản (kh:) không làm ngày thành tím');

// ---- P5. người lương tháng → chênh ghi "lương tháng"
eq(mot('907').thang.chenh, 'lương tháng', 'P5a. 907 lương tháng: không tính chênh');
eq(mot('907').nhan, ['ft'], 'P5b. 907 nhãn lương tháng');

// ---- P6. Còn việc + từng ca: chữ, màu, lịch sử HRM ca này
eq(mot('903').viec, [{ d: D(3), mau: 'cam', chu: 'Ca sáng LHP · HRM phạt' }], 'P6a. 903 còn việc cam');
eq(mot('904').viec, [{ d: D(3), mau: 'tim', chu: 'Ca sáng HS · Máy lập phiếu cộng 99.000đ' }], 'P6b. 904 còn việc tím (máy sẽ làm sau khi chốt)');
const v9 = mot('909').viec;
ok(v9.length === 1 && v9[0].mau === 'tim' && /máy sẽ lập phiếu cộng 99\.000đ/.test(v9[0].chu), `P6c. 909 còn việc tím theo sổ máy (${J(v9)})`);
const c2 = mot('902').ca.find((x) => x.d === D(2));
ok(c2.viec.mau === 'do' && /HRM đổi sau chốt/.test(c2.viec.chu) && c2.chot === true, `P6d. 902 ca 02/12: đỏ, đã chốt (${J(c2.viec)})`);
ok(c2.ls.length === 2 && /^02\/12 chốt: 115\.000$/.test(c2.ls[0].chu) && /^03\/12: −85\.000 · HRM phạt$/.test(c2.ls[1].chu), `P6e. 902 lịch sử HRM ca này (${J(c2.ls)})`);
eq(mot('902').viec.map((x) => [x.d, x.mau]), [[D(2), 'do']], 'P6f. 902 còn việc đỏ');
const c6 = mot('906').ca[0];
ok(c6.viec.mau === 'tim' && c6.ls.length === 0, `P6g. 906 ca 02/12 tím, chưa có lịch sử (${J(c6.viec)})`);
const c1 = mot('901').ca;
eq(c1.map((x) => [x.d, x.chot, x.viec.mau]), [[D(1), true, 'khop'], [D(2), true, 'khop'], [D(3), false, 'khop']], 'P6h. 901 từng ca: đã chốt / chưa chốt, ✓ Khớp');
const c5 = mot('905').ca[0];
ok(c5.viec.mau === 'trang' && /Chờ file HRM được Tính lại lương sau ngày 04\/12/.test(c5.viec.chu), `P6i. 905 ca ngày chờ file: chữ ⚪ lý do (${J(c5.viec)})`);
ok(mot('908').ca[0].tc.tien === 12500 && mot('908').ca[0].tc.nguon === 'phieu', 'P6j. 908 ô tiền ăn thông ca của ca');
ok(mot('999') === null, 'P6k. người không có trong tháng → null');

// ---- P7. ngày cần nạp sổ: ngày 🔴 + ngày đã chốt có dòng của người này trong dong_ls
const TT7 = [M0(D(1), { chot: CHOT, trang: 'khop', dong_ls: ['909||HS|Sáng|lam'] }), M0(D(2), { chot: CHOT, trang: 'doi', dong_ls: ['902||LHP|Sáng|lam'] }), M0(D(3), { dong_ls: ['909||HS|Sáng|lam'] })];
eq(ngayDoc({ tt: TT7, p: { e: 909, ma: '909' } }), [D(1), D(2)], 'P7a. 909: ngày có dòng trong dong_ls + ngày đỏ (chưa chốt thì không)');
eq(ngayDoc({ tt: TT7, p: { e: 901, ma: '901' } }), [D(2)], 'P7b. 901: chỉ ngày đỏ');
const q = quetThang(goc());
ok(dsNguoi({ ...goc(), q }).length === 10 && motNguoi({ ...goc(), q, g: '902' }).dai.length === 7, 'P7c. quét tháng một lần dùng cho cả danh sách lẫn một người');

console.log(hong.length ? `HỎNG ${hong.length} / ${n}:\n- ${hong.join('\n- ')}` : `ĐẠT ${n}/${n}`);
process.exit(hong.length ? 1 : 0);
