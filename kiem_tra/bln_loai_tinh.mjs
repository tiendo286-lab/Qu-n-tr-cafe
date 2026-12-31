// Bài thử hàm thuần docs/js/bln_loai_tinh.js (Đối soát lương HRM — thẻ "Theo loại việc", anh Tiến chốt 30/12/2026). Mã, tên, số tiền đều giả.
// Chạy: node kiem_tra/bln_loai_tinh.mjs
import './_dem_jsc.js';   // jsc không có console / process
import { HOP_KHOA_CHON, MAY_NHOM, NHOM, demLoai, dsLoai, gioMayDs, hopLoai, laNghiX2, loiDs, nguoiLoai, nguoiNh, nhomCho, quaTai, quetLoai, soSanh } from '../docs/js/bln_loai_tinh.js';
import { SUA_SOM_XUNG, SUA_SOM_XUNG_SAP, goiSuaSom, khoaBoTich, khoaBuCa, khoaGiuPhat, soChot, suaSom, trangNgay, viecNgay } from '../docs/js/bln_ngay_tinh.js';
import { khoaDuyet, khoaNghiViec, khoaThu } from '../docs/js/bang_luong_ngay_tinh.js';
import { viecBuCa } from '../docs/js/hrm_tuan_tinh.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const J = (x) => JSON.stringify(x);
const eq = (a, b, m) => ok(J(a) === J(b), `${m} — được ${J(a)}, mong ${J(b)}`);

// ---- 7 ngày: 05 khớp hết · 06 ĐÃ CHỐT · 07 Cần xử lý · 08 còn 2 buổi chưa duyệt · 09 trống · 10 = hôm nay · 11 chưa tới
const HOM = '2026-12-10', D0 = '2026-12-05', D3 = '2026-12-06', D1 = '2026-12-07', D2 = '2026-12-08', D9 = '2026-12-09', D4 = HOM, D5 = '2026-12-11';
const DS = [D0, D3, D1, D2, D9, D4, D5];
const W0 = (o = {}) => ({ in: '06:45', out: '12:30', gio: 5.75, luong: 115000, muc: 20000, phat: 0, cong: 0, tru: 0, ...o });
const H0 = (o = {}) => ({ cs: 'LHP', ten: 'Ca Sáng', vao: '06:44', ra: '12:31', gio: 5.75, luong: 115000, phat: 0, pc: 0, cong: 0, tru: 0, tu: 0, qi: 0, qo: 0, ...o });
const HT = (o = {}) => ({ cs: '', ten: '', vao: '', ra: '', gio: 0, luong: null, phat: 0, pc: 0, cong: 0, tru: 0, tu: 0, qi: 0, qo: 0, khongCa: true, ...o });
const WN = (o = {}) => ({ in: '', out: '', gio: 0, luong: null, muc: null, phat: 0, cong: 0, tru: 0, ...o });
const R = (o = {}) => ({ e: 901, code: '901', name: 'Nhân viên Một', d: D1, cs: 'LHP', ca: 'Sáng', kieu: 'lam', r: 501, nhan: [], hrmVi: '', lech: [], lechP: [], ghi: [], items: [], web: W0(), hrm: H0(), tt: 'khop', ...o });
const job = (o = {}) => ({ k: 'x2:71', loai: 'cong', nguon: 'x2', e: 901, ma: '901', ten: 'Nhân viên Một', d: D1, ca: 'Sáng', cs: 'LHP', tien: 99000, gc: 'ghi chú thử', ...o });
const PHAT_TU = 'HRM tự phạt 200.000đ (Thiếu chấm công) mà web không phạt — xoá ca / xoá phạt trên HRM, hoặc ghi phạt trên web';
const CHU_TCC = 'HRM chưa có ca này — thêm ca / bổ sung chấm công trên HRM';

// ngày 07 (Cần xử lý)
const rCa = R({ e: 903, code: '903', name: 'Nhân viên Ba', cs: 'HS', ca: 'Chiều', r: 531, web: W0({ in: '12:30', out: '17:30', gio: 5, luong: 100000 }), hrm: HT({ tu: 200000, phat: 200000 }),
  thu: { k: khoaThu(903, D1, 531), chu: CHU_TCC, duyet: false }, nv: { k: khoaNghiViec(903, D1, 531), chu: CHU_TCC, duyet: false },
  lech: [CHU_TCC, 'HRM đang tự phạt 200.000đ (Thiếu chấm công) — bổ sung chấm công thì hết phạt'], tt: 'lech' });                       // Ca thiếu trên HRM (máy bù cả ca được)
const boCa = { k: 'ca:531:903', nguon: 'ca', e: 903, ma: '903', ten: 'Nhân viên Ba', d: D1, ca: 'Chiều', cs: 'HS', tien: 200000,
  gio: { ben: 'ca', vao: '12:30', ra: '17:30', ca_hrm: 'Ca chiều', tg: '12:30 - 17:30' }, vi: 'HRM có lịch mà không chấm công ca này — anh chọn Máy bù cả ca' };
const kG = khoaDuyet(904, D1, 541, 3.5, 6);
const rGio = R({ e: 904, code: '904', name: 'Nhân viên Bốn', r: 541, web: W0({ gio: 6, luong: 120000 }), hrm: H0({ gio: 3.5, luong: 70000 }),
  gio: { k: kG, chu: 'Giờ tính lương lệch 2.5 giờ: web 6 · HRM 3.5', duyet: false }, lech: ['Giờ tính lương lệch 2.5 giờ: web 6 · HRM 3.5'], tt: 'lech' });   // Giờ: lệch 2,5 giờ
const rPhat = R({ e: 905, code: '905', name: 'Nhân viên Năm', cs: 'ĐK', ca: 'Tối', r: 551, hrm: H0({ cs: 'ĐK', ten: 'Ca Tối', phat: 200000, tu: 200000 }), lech: [PHAT_TU], tt: 'lech' });   // Phạt & phiếu
const rNghi = R({ e: 906, code: '906', name: 'Nhân viên Sáu', ca: 'Tối', r: null, cover: 12, kieu: 'nghi', ly: 'nho_ql', nghiDuyet: true, nhan: ['nghi'], web: WN({ tru: 115000 }), hrm: HT(),
  items: [{ k: 'tru:12', loai: 'tru', cot: 'tru', tien: 115000, trang: 'chua' }], lechP: ['HRM chưa có phiếu trừ 115.000đ (nghỉ nhờ QL tìm)'], lechPK: ['tru:12'],
  ghi: ['Nghỉ: Nhờ quản lý tìm · Nhân viên Bảy làm thay (x2)'], tt: 'phieu' });                                                           // Nghỉ & x2: máy lập phiếu trừ
const rHo = R({ e: 907, code: '907', name: 'Nhân viên Bảy', ca: 'Tối', r: 561, nhan: ['ho', 'x2'], web: W0({ in: '17:30', out: '22:30', gio: 5, luong: 100000, cong: 99000 }),
  hrm: H0({ ten: 'Ca Tối', vao: '17:29', ra: '22:31', gio: 5, luong: 100000 }), items: [{ k: 'x2:71', loai: 'x2', cot: 'cong', tien: 99000, trang: 'chua' }],
  lechP: ['HRM chưa có phiếu cộng 99.000đ (x2)'], lechPK: ['x2:71'], ghi: ['Làm hộ Nhân viên Sáu (x2)'], tt: 'phieu' });                    // Nghỉ & x2: người làm hộ, máy lập phiếu x2
const rQuen = R({ e: 908, code: '908', name: 'Nhân viên Tám', cs: 'ĐK', r: 571, hrm: H0({ cs: 'ĐK', vao: '06:44', ra: '', gio: 0, luong: 0, qo: 20000, phat: 20000 }),
  lech: ['Thiếu check out — HRM chưa có giờ ra'], tt: 'lech' });                                                                          // quên check out: máy bù giờ (chỉ xem ở Giờ)
const rMa = R({ e: null, code: 'X77', name: 'Hrm X77', kieu: 'hrm', r: undefined, web: null, lech: ['Mã này chỉ có trên HRM, web không có người này'], tt: 'lech' });   // Ghép mã
const rNghiCong = R({ e: 910, code: '910', name: 'Nhân viên Mười', cs: 'LL', ca: 'Chiều', r: null, kieu: 'nghi', ly: 'tu_tim', web: WN(), hrm: H0({ cs: 'LL', ten: 'Ca Chiều' }), nhan: ['nghi'],
  lech: ['Web ghi nghỉ mà HRM vẫn có công ca này — kiểm tra'], tt: 'lech' });                                                              // Ca thiếu / sai trên web + Nghỉ & x2 (anh phải chọn)
const rNghiKhop = R({ e: 911, code: '911', name: 'Nhân viên Mười Một', ca: 'Chiều', r: null, kieu: 'nghi', ly: 'tu_tim', web: WN(), hrm: HT(), nhan: ['nghi'] });   // Nghỉ & x2: đã khớp
const rKhop = R({});                                                                                                                      // khớp — không ở nhóm nào
// ngày 08 (còn 2 buổi chưa duyệt)
const rNghi2 = R({ e: 909, code: '909', name: 'Nhân viên Chín', d: D2, cs: 'HS', r: null, cover: 13, kieu: 'nghi', ly: 'nho_ql', nghiDuyet: true, nhan: ['nghi'], web: WN({ tru: 90000 }), hrm: HT(),
  items: [{ k: 'tru:13', loai: 'tru', cot: 'tru', tien: 90000, trang: 'chua' }], lechP: ['HRM chưa có phiếu trừ 90.000đ (nghỉ nhờ QL tìm)'], lechPK: ['tru:13'], tt: 'phieu' });
const kG2 = khoaDuyet(904, D2, 542, 2, 5);
const rGio2 = R({ e: 904, code: '904', name: 'Nhân viên Bốn', d: D2, r: 542, web: W0({ gio: 5, luong: 100000 }), hrm: H0({ gio: 2, luong: 40000 }),
  gio: { k: kG2, chu: 'Giờ tính lương lệch 3 giờ: web 5 · HRM 2', duyet: false }, lech: ['Giờ tính lương lệch 3 giờ: web 5 · HRM 2'], tt: 'lech' });
// ngày 06 (đã chốt) và 10 (hôm nay), 11 (chưa tới): có việc nhưng KHÔNG được lấy
const rChot = R({ e: 905, code: '905', name: 'Nhân viên Năm', d: D3, cs: 'ĐK', r: 552, hrm: H0({ cs: 'ĐK', phat: 200000, tu: 200000 }), lech: [PHAT_TU], tt: 'lech' });
const rNay = R({ e: 905, code: '905', name: 'Nhân viên Năm', d: D4, cs: 'ĐK', r: 553, hrm: H0({ cs: 'ĐK', phat: 200000, tu: 200000 }), lech: [PHAT_TU], tt: 'lech' });
const rToi = R({ e: 905, code: '905', name: 'Nhân viên Năm', d: D5, cs: 'ĐK', r: 554, hrm: H0({ cs: 'ĐK', phat: 200000, tu: 200000 }), lech: [PHAT_TU], tt: 'lech' });

const B = { ngay: { [D0]: { rows: [R({ d: D0 })] }, [D3]: { rows: [rChot] }, [D1]: { rows: [rCa, rGio, rPhat, rNghi, rHo, rQuen, rMa, rNghiCong, rNghiKhop, rKhop] },
  [D2]: { rows: [rNghi2, rGio2] }, [D9]: { rows: [] }, [D4]: { rows: [rNay] }, [D5]: { rows: [rToi] } } };
const vTru = job({ k: 'tru:12', loai: 'tru', nguon: 'tru', e: 906, ma: '906', ten: 'Nhân viên Sáu', ca: 'Tối', tien: 115000 });
const vX2 = job({ k: 'x2:71', e: 907, ma: '907', ten: 'Nhân viên Bảy', ca: 'Tối', tien: 99000 });
const vQuen = { k: 'gio:571:908', loai: 'gio', nguon: 'quen', e: 908, ma: '908', ten: 'Nhân viên Tám', d: D1, ca: 'Sáng', cs: 'ĐK', tien: 20000, gio: { ben: 'ra', gio: '12:30', cu: '', ca_hrm: 'Ca Sáng' } };
const vTru2 = job({ k: 'tru:13', loai: 'tru', nguon: 'tru', e: 909, ma: '909', ten: 'Nhân viên Chín', d: D2, cs: 'HS', tien: 90000 });
const V = { viec: [vTru, vX2, vQuen, vTru2], bo: [boCa], khop: [] };
// định biên: ca Sáng LHP ngày 07 cần 3, HRM có 1 → thiếu 2 (một ô Đồng ý thiếu)
const DEM = { coL: true, hrmCo: { [`${D1}|Sáng|LHP`]: 1 }, tmCo: {}, tvCo: {}, nvCo: {}, chCo: {} }, CAN = new Map([[`${D1}|Sáng|LHP`, 3]]);
const MUC = new Map([[D0, { d: D0, file_moi: true }], [D3, { d: D3, chot: { luc: '2026-12-08 10:00', boi: 'Chủ' }, trang: 'da_chot', may: { tong: 0 } }], [D1, { d: D1, file_moi: true }],
  [D2, { d: D2, chua_duyet: 2, file_moi: true }], [D9, { d: D9, file_moi: true }], [D4, { d: D4, file_moi: false }], [D5, { d: D5 }]]);
const ctxOf = (duyet = new Set()) => (d) => ({ d, duyet, boTich: duyet, thuKhac: {}, moi: {}, dem: DEM, can: CAN, V: viecNgay(V, d), hoan: [] });
const rowsOf = (d) => B.ngay[d]?.rows || [];
const TT = (cx) => DS.map((d) => ({ d, ...trangNgay({ d, homNay: HOM, tt: MUC.get(d) || {}, fileMoi: !!MUC.get(d)?.file_moi, rows: rowsOf(d), ctx: cx(d) }) }));
const quet = (duyet = new Set(), docs = null, coT = true) => { const cx = ctxOf(duyet); return quetLoai({ B, ctx: cx, tt: MUC, T: coT ? TT(cx) : null, ds: DS, homNay: HOM, docs }); };
const CAN_GHEP = [{ e: 950, code: 'TV12', name: 'Thử Việc Mười Hai', ngay: [D1, D2], goiY: '' }];
const dongOf = (Q, r) => Q.ngay.flatMap((N) => N.dong).find((z) => z.r === r);
const tenDs = (L) => L.flatMap((N) => N.dong.map((z) => `${N.d.slice(8)}:${z.r.code}`));

// ---- L1. nhóm, thứ tự, chia theo loại chỗ cần chọn
eq(NHOM.map(([k]) => k), ['ghep', 'ca_hrm', 'ca_web', 'gio', 'nghi', 'phat', 'dinh', 'tra'], 'L1a. 8 nhóm đúng thứ tự nút');
eq(NHOM.map(([, t]) => t), ['Ghép mã với HRM', 'Ca thiếu trên HRM', 'Ca thiếu / sai trên web', 'Giờ', 'Nghỉ & x2', 'Phạt & phiếu', 'Định biên', 'Trả ngoài'], 'L1b. tên nút nhóm');
eq(['ma', 'them', 'thieu_cc', 'khongca', 'nghi_cong', 'khac_cs', 'khac_ca', 'bu', 'gio', 'thieu_ra', 'tm_tien', 'tm_cong', 'phat2', 'phat_lech', 'phat_khac', 'phat_tu', 'phieu_hrm', 'bo', 'la', 'ft_sai', 'chu_moi_la'].map(nhomCho),
  ['ghep', 'ca_hrm', 'ca_hrm', 'ca_web', 'ca_web', 'ca_web', 'ca_web', 'ca_web', 'gio', 'gio', 'tra', 'tra', 'phat', 'phat', 'phat', 'phat', 'phat', 'phat', 'phat', 'phat', 'phat'], 'L1c. loại chỗ cần chọn → nhóm (loại lạ vào Phạt & phiếu)');
eq(MAY_NHOM, ['ca_hrm', 'nghi', 'phat'], 'L1d. nhóm có hộp Cho máy sửa cả loạt');
ok(laNghiX2(rNghi) && laNghiX2(rHo) && laNghiX2(rNghiKhop) && !laNghiX2(rGio) && !laNghiX2(rQuen) && laNghiX2(R({ items: [{ k: 'phat:3', loai: 'phat', cot: 'phat', tien: 200000 }] })), 'L1e. dòng nghỉ / x2 / trừ / phạt');

// ---- L2. quét tháng: chỉ ngày chưa chốt đã qua; khoá dòng như số lúc chốt; trạng thái ngày
const Q = quet();
eq(Q.ngay.map((N) => N.d), [D0, D1, D2, D9], 'L2a. bỏ ngày đã chốt, hôm nay, ngày chưa tới');
{ const N1 = Q.ngay.find((N) => N.d === D1), N2 = Q.ngay.find((N) => N.d === D2);
  eq(N1.dong.map((z) => z.dong), soChot(rowsOf(D1), { d: D1, ...ctxOf()(D1) }).map((s) => s.dong), 'L2b. khoá dòng = khoá của số lúc chốt (cùng thứ tự)');
  ok(N1.san && N1.t.trang === 'can_xu_ly' && !N2.san && N2.vi === 'còn 2 buổi chưa duyệt', `L2c. ngày 07 Cần xử lý, ngày 08 chưa sẵn sàng (${J([N1.t, N2.t])})`);
  eq(quet(new Set(), null, false).ngay.map((N) => [N.d, N.t.trang, N.vi]), Q.ngay.map((N) => [N.d, N.t.trang, N.vi]), 'L2d. không truyền T thì tự tính trạng thái ngày như trang');
  ok(dongOf(Q, rGio).g === '904' && dongOf(Q, rMa).g === 'X77', 'L2e. người = mã gọn'); }

// ---- L3. số trên các nút nhóm
const Dm = demLoai(Q, { can: CAN_GHEP });
eq({ ...Dm, nghiSub: undefined }, { ghep: 2, ca_hrm: 1, ca_web: 1, gio: 2, nghi: 4, phat: 1, dinh: 1, tra: 0, nghiSub: undefined, gioMay: 1, nhChua: 0, nhTat: 0 }, 'L3a. số từng nhóm (ghép = 1 mã web + 1 mã chỉ có trên HRM; giờ = 07 + 08)');
eq(Dm.nghiSub, { chon: 1, may: 3, xong: 1 }, 'L3b. Nghỉ & x2: anh phải chọn 1 · máy làm 3 · đã khớp 1');
ok(!Q.ngay.some((N) => N.dong.some((z) => z.r === rChot || z.r === rNay || z.r === rToi)), 'L3c. dòng ngày đã chốt / hôm nay / chưa tới không vào');
// mọi dòng còn chỗ chưa chọn nằm ở ít nhất một nhóm việc (không tính Nghỉ & x2) — không sót
ok(Q.ngay.every((N) => N.dong.every((z) => !z.x.con || [...z.mo].some((k) => k !== 'nghi' && NHOM.some(([kk]) => kk === k)))), 'L3d. dòng còn chỗ chưa chọn luôn ở một nhóm việc');
ok(Q.ngay.every((N) => N.dong.every((z) => z.x.cho.every((q) => z.nhom.has(nhomCho(q.loai))))), 'L3e. mỗi chỗ cần chọn đều có nhóm');

// ---- L4. danh sách của nhóm: theo ngày, dòng đã chọn vẫn ở lại, số giảm
eq(tenDs(dsLoai(Q, 'gio')), ['07:904', '08:904'], 'L4a. Giờ: hai ngày, mỗi ngày một dòng');
{ const L = dsLoai(Q, 'gio'); ok(L[0].san && !L[1].san && L[1].vi === 'còn 2 buổi chưa duyệt', 'L4b. ngày chưa sẵn sàng có lý do xám'); }
{ const Q2 = quet(new Set([kG])), D = demLoai(Q2, { can: CAN_GHEP });
  ok(D.gio === 1 && tenDs(dsLoai(Q2, 'gio')).length === 2 && dongOf(Q2, rGio).x.chon?.chu === '✓ Theo HRM (Duyệt)', `L4c. chọn Theo HRM: số Giờ 2 → 1, dòng vẫn ở danh sách với ✓ (${D.gio})`); }
eq(tenDs(dsLoai(Q, 'ca_hrm')), ['07:903'], 'L4d. Ca thiếu trên HRM');
eq(tenDs(dsLoai(Q, 'ca_web')), ['07:910'], 'L4e. Ca thiếu / sai trên web');
eq(tenDs(dsLoai(Q, 'phat')), ['07:905'], 'L4f. Phạt & phiếu');
eq(tenDs(dsLoai(Q, 'ghep')), ['07:X77'], 'L4g. Ghép: dòng mã chỉ có trên HRM');
eq(tenDs(dsLoai(Q, 'nghi', { sub: 'chon' })), ['07:910'], 'L4h. Nghỉ & x2 · Anh phải chọn');
eq(tenDs(dsLoai(Q, 'nghi', { sub: 'may' })), ['07:906', '07:907', '08:909'], 'L4i. Nghỉ & x2 · Máy làm sau khi Chốt ngày (mỗi người một dòng)');
eq(tenDs(dsLoai(Q, 'nghi', { sub: 'xong' })), ['07:911'], 'L4j. Nghỉ & x2 · Đã khớp / không phải làm');
{ const L = dsLoai(Q, 'dinh'); ok(L.length === 1 && L[0].d === D1 && L[0].db.length === 1 && L[0].db[0].ca === 'Sáng' && L[0].db[0].cs === 'LHP' && L[0].db[0].db.st === 'thieu' && L[0].db[0].db.diff === -2, `L4k. Định biên: ca Sáng LHP thiếu 2 (${J(L)})`); }
eq(dsLoai(Q, 'tra'), [], 'L4l. Trả ngoài trống');
eq(gioMayDs(Q).map((x) => `${x.d.slice(8)}:${x.dg.r.code}`), ['07:908'], 'L4m. quên check out: chỉ ở bảng máy tự bù của nhóm Giờ');
ok(!Q.ngay.some((N) => N.dong.some((z) => z.r === rQuen && z.nhom.size)), 'L4n. dòng bù giờ không ở nhóm việc nào');
ok(dongOf(Q, rQuen).buGio.length === 1 && dongOf(Q, rNghi).buGio.length === 0, 'L4o. ô tím bù giờ nhận đúng');

// ---- L5. lọc một người
{ const D = demLoai(Q, { ai: '904', can: CAN_GHEP }); eq(D, { ghep: 0, ca_hrm: 0, ca_web: 0, gio: 2, nghi: 0, phat: 0, dinh: null, tra: 0, nghiSub: { chon: 0, may: 0, xong: 0 }, gioMay: 0, nhChua: 0, nhTat: 0 }, 'L5a. lọc 904: chỉ còn Giờ 2, Định biên không theo người'); }
{ const D = demLoai(Q, { ai: 'TV12', can: CAN_GHEP }); ok(D.ghep === 1 && D.gio === 0 && D.dinh === null, 'L5b. lọc mã web chưa ghép: Ghép 1'); }
{ const D = demLoai(Q, { ai: '999', can: CAN_GHEP }); ok(Object.entries(D).every(([k, v]) => (k === 'dinh' ? v === null : k === 'nghiSub' ? !v.chon && !v.may && !v.xong : v === 0)), 'L5c. người không có việc: mọi nút 0'); }
eq(dsLoai(Q, 'phat', { ai: '999' }), [], 'L5d. danh sách trống khi người không có việc ở nhóm');
eq(dsLoai(Q, 'dinh', { ai: '904' }), [], 'L5e. Định biên không theo người');
eq(tenDs(dsLoai(Q, 'nghi', { sub: 'may', ai: '907' })), ['07:907'], 'L5f. Nghỉ & x2 lọc người');
{ const P = nguoiLoai(Q, { can: CAN_GHEP });
  eq(P.map((p) => [p.g, p.n]), [['903', 1], ['904', 2], ['905', 1], ['906', 1], ['907', 1], ['909', 1], ['910', 1], ['TV12', 1], ['X77', 1]], 'L5g. người còn việc + số việc (Nghỉ & x2 chỉ đếm phần máy làm)');
  ok(P.find((p) => p.g === '904').ten === 'Nhân viên Bốn' && P.find((p) => p.g === 'TV12').ma === 'TV12', 'L5h. mã + tên');
  ok(!P.some((p) => p.g === '908' || p.g === '911' || p.g === '901'), 'L5i. người không còn việc không vào danh sách');
  ok(nguoiLoai(Q, { can: CAN_GHEP, giu: '908' }).some((p) => p.g === '908' && p.n === 0), 'L5j. người đang lọc vẫn giữ trong danh sách dù hết việc'); }

// ---- L6. hộp Cho máy sửa cả loạt
{ const H = hopLoai(Q, 'nghi'), gs = goiSuaSom({ d: D1, rows: rowsOf(D1), ctx: ctxOf()(D1), doc: null });
  const mong = gs.filter((y) => [dongOf(Q, rNghi).dong, dongOf(Q, rHo).dong].includes(y.dong));
  ok(H.ngay.length === 1 && H.ngay[0].d === D1 && J(H.ngay[0].ds) === J(mong) && mong.length === 2, `L6a. Nghỉ & x2: đúng các dòng "Sửa các dòng đã chọn" của ngày 07 (${J(H.ngay)})`);
  eq(H.ngay[0].ds.flatMap((y) => y.viec.map((v) => v.k)), ['tru:12', 'x2:71'], 'L6b. việc máy: phiếu trừ + phiếu x2');
  ok(H.n === 2 && H.xam.length === 1 && H.xam[0].d === D2 && H.xam[0].r === rNghi2 && H.xam[0].ly === 'còn 2 buổi chưa duyệt', `L6c. ngày chưa sẵn sàng → xám kèm lý do (${J(H.xam)})`);
  ok(H.chua === 1, `L6d. dòng còn chỗ chưa chọn chỉ đếm (${H.chua})`);
  ok(!H.ngay[0].ds.some((y) => y.r === rQuen), 'L6e. bù giờ không vào hộp Nghỉ & x2'); }
{ const H = hopLoai(Q, 'ca_hrm'); ok(H.n === 0 && H.chua === 1 && !H.ngay.length, 'L6f. Ca thiếu trên HRM chưa chọn Máy bù cả ca → chưa mời, đếm 1 dòng chưa chọn'); }
{ const Q2 = quet(new Set([khoaBuCa(rCa, false)])), H = hopLoai(Q2, 'ca_hrm');
  ok(H.n === 1 && J(H.ngay[0].ds[0].viec.map((v) => ({ k: v.k, dong: v.dong, phat: v.gio?.phat }))) === J([{ k: boCa.k, dong: dongOf(Q2, rCa).dong, phat: false }]) && H.chua === 0,
    `L6g. đã chọn Máy bù cả ca → hộp mời đúng việc bù cả ca (${J(H.ngay)})`);
  eq(H.ngay[0].ds[0].viec[0].k, viecBuCa({ ...boCa }, false).k, 'L6h. việc bù cả ca như trang ngày'); }
{ const H = hopLoai(Q, 'phat'); ok(H.n === 0 && H.chua === 1, 'L6i. Phạt & phiếu chưa chọn → chưa mời'); }
{ const Q2 = quet(new Set([khoaGiuPhat(rPhat)])), H = hopLoai(Q2, 'phat'); ok(H.n === 0 && H.chua === 0, 'L6j. Giữ phạt HRM: không có việc máy → không mời'); }
{ const H = hopLoai(Q, 'nghi', { ai: '907' }); ok(H.n === 1 && H.ngay[0].ds[0].r === rHo && !H.xam.length, 'L6k. hộp chỉ dòng của người đang lọc'); }
eq(hopLoai(Q, 'gio'), { ngay: [], n: 0, xam: [], chua: 0 }, 'L6l. nhóm không có hộp');
// dòng máy đã nhận việc (Sửa các dòng đã chọn): khoá, hộp không mời lại
{ const dn = dongOf(Q, rNghi).dong, docs = new Map([[D1, { khoa: [{ dong: dn, ks: ['blb:20261207:1'] }], may: [{ id: 1, k: 'tru:12', loai: 'tru', nguon: 'tru', ngay: D1, ca: 'Tối', cs: 'LHP', tien: 115000, trang: 'cho', som: true, dong: dn }], ls: [] }]]);
  const Q2 = quet(new Set(), docs), H = hopLoai(Q2, 'nghi');
  ok(dongOf(Q2, rNghi).khoa && !dongOf(Q2, rHo).khoa, 'L6m. dòng máy đã nhận việc → khoá');
  ok(H.n === 1 && H.ngay[0].ds[0].r === rHo, `L6n. hộp không mời lại dòng khoá (${J(H.ngay)})`); }
// ngày có việc máy mà chưa đọc được sổ của ngày → không mời (tránh gửi trùng), ghi lý do
{ const M2 = new Map(MUC); M2.set(D1, { ...MUC.get(D1), may: { tong: 1 } }); const cx = ctxOf();
  const Q2 = quetLoai({ B, ctx: cx, tt: M2, T: TT(cx), ds: DS, homNay: HOM, docs: new Map() }), H = hopLoai(Q2, 'nghi');
  ok(!H.n && H.xam.some((x) => x.d === D1 && /sổ máy/.test(x.ly)), `L6o. chưa đọc sổ máy của ngày → xám, không mời (${J(H.xam)})`); }

// ---- L7. quá 60 việc máy một ngày · dấu số liệu trước khi gửi
{ const v = (k) => Array.from({ length: k }, (_, i) => ({ k: `x2:${i}` }));
  eq(quaTai([{ d: D1, viec: v(61) }]), [D1], 'L7a. 61 việc một ngày → quá');
  eq(quaTai([{ d: D1, viec: v(30) }, { d: D1, viec: v(31) }, { d: D2, viec: v(5) }]), [D1], 'L7b. cộng các dòng cùng ngày');
  eq(quaTai([{ d: D1, viec: v(60) }, { d: D2, viec: v(60) }]), [], 'L7c. đúng 60 việc mỗi ngày → được'); }
{ const ds = hopLoai(Q, 'nghi').ngay[0].ds, s = soSanh(ds);
  ok(s === soSanh(JSON.parse(J(ds))) && s === soSanh([...ds].reverse()), 'L7d. cùng số liệu → cùng dấu (không phụ thuộc thứ tự)');
  const doiTien = JSON.parse(J(ds)); doiTien[0].viec[0].tien += 1000;
  const doiKhoa = JSON.parse(J(ds)); doiKhoa[1].khoa = [...doiKhoa[1].khoa, 'bla:1:20261207:1'];
  ok(soSanh(doiTien) !== s && soSanh(doiKhoa) !== s && soSanh(ds.slice(1)) !== s, 'L7e. đổi tiền / đổi khoá / mất dòng → dấu khác');
  // người khác đổi cách chọn mà không sinh việc máy (vd Giữ phạt HRM → Anh tự sửa trên HRM): việc + khoá như cũ, chỉ chữ cách chọn khác → dấu khác (rà soát 31/12)
  const doiChu = JSON.parse(J(ds)); doiChu[0].chu = `${doiChu[0].chu || ''} · Anh tự sửa trên HRM`;
  ok(typeof ds[0].chu === 'string' && soSanh(doiChu) !== s, `L7f. đổi cách đã chọn (chữ) → dấu khác (${J(ds[0].chu)})`); }

// ---- L8. ca Nghỉ hẳn Chủ chưa chọn tiền (ctx.nh = app_cv_nghi_han_ds của ngày; trangNgay đếm n.nh → ngày Cần xử lý, máy chủ chặn Chốt ngày):
//      vào Nghỉ & x2 › Anh phải chọn; ca đã chọn tiền ở lại (✓ Đã chọn + Đổi) nhưng không đếm; ngày chỉ có ca nghỉ hẳn vẫn hiện (rà soát 31/12)
{ const NHx = [{ id: 71, date: D1, code: '912', name: 'Nhân viên Mười Hai', employee_id: 912, shift: 'Tối', branch: 'LHP', ca: 'Tối', gio: 5.5, nh_chon: null, da_duyet: true },
    { id: 72, date: D1, code: '913', name: 'Nhân viên Mười Ba', employee_id: 913, shift: 'Sáng', branch: 'ĐK', ca: 'Sáng', gio: 5.75, nh_chon: 'phat', da_duyet: true },
    { id: 73, date: D9, code: '912', name: 'Nhân viên Mười Hai', employee_id: 912, shift: 'Sáng', branch: 'HS', ca: 'Sáng', gio: 5.75, nh_chon: null, da_duyet: true },
    { id: 74, date: D3, code: '914', name: 'Nhân viên Mười Bốn', employee_id: 914, shift: 'Sáng', branch: 'HS', ca: 'Sáng', gio: 5.75, nh_chon: null, da_duyet: true }];   // ngày 06 đã chốt: không vào
  const cx0 = ctxOf(), cx = (d) => ({ ...cx0(d), nh: NHx.filter((x) => x.date === d) });
  const Qn = quetLoai({ B, ctx: cx, tt: MUC, T: null, ds: DS, homNay: HOM, docs: null }), N1 = Qn.ngay.find((N) => N.d === D1), N9 = Qn.ngay.find((N) => N.d === D9);
  ok(J(N1.nh.map((x) => x.id)) === '[71,72]' && J(N9.nh.map((x) => x.id)) === '[73]' && N9.t.trang === 'can_xu_ly' && !Qn.ngay.some((N) => N.nh.some((x) => x.id === 74)),
    `L8a. ca nghỉ hẳn theo ngày; ngày 09 chỉ có ca nghỉ hẳn chưa chọn → Cần xử lý; ngày đã chốt không vào (${J(Qn.ngay.map((N) => [N.d, N.t.trang, N.nh.map((x) => x.id)]))})`);
  const Dn = demLoai(Qn, { can: CAN_GHEP });
  ok(Dn.nghiSub.chon === 3 && Dn.nghiSub.may === 3 && Dn.nghi === 6 && Dn.nhChua === 2 && Dn.nhTat === 3 && Dn.ca_hrm === 1 && Dn.gio === 2,
    `L8b. Nghỉ & x2: anh phải chọn 1 dòng + 2 ca nghỉ hẳn chưa chọn = 3; nút nhóm 6; nhóm khác không đổi (${J(Dn)})`);
  const Lc = dsLoai(Qn, 'nghi', { sub: 'chon' });
  ok(J(Lc.map((N) => [N.d, N.dong.length, N.nh.map((x) => x.id)])) === J([[D1, 1, [71, 72]], [D9, 0, [73]]]),
    `L8c. phần Anh phải chọn: ngày 07 (1 dòng + 2 ca nghỉ hẳn, ca đã chọn ở lại) · ngày 09 chỉ ca nghỉ hẳn (${J(Lc.map((N) => [N.d, N.dong.length, N.nh.map((x) => x.id)]))})`);
  ok(dsLoai(Qn, 'nghi', { sub: 'may' }).every((N) => !N.nh.length) && dsLoai(Qn, 'gio').every((N) => !N.nh.length), 'L8d. ca nghỉ hẳn chỉ ở Nghỉ & x2 › Anh phải chọn');
  const D12 = demLoai(Qn, { ai: '912' }), L12 = dsLoai(Qn, 'nghi', { ai: '912', sub: 'chon' });
  ok(D12.nghiSub.chon === 2 && D12.nhTat === 2 && J(L12.map((N) => [N.d, N.dong.length, N.nh.map((x) => x.id)])) === J([[D1, 0, [71]], [D9, 0, [73]]]) && nguoiNh({ code: '', employee_id: 915 }) === 'e915',
    `L8e. lọc người 912: 2 ca nghỉ hẳn, chỉ ca của người đó; không mã thì mã số web (${J(L12.map((N) => [N.d, N.nh.map((x) => x.id)]))})`);
  const P = nguoiLoai(Qn, { can: CAN_GHEP }), p12 = P.find((x) => x.g === '912');
  ok(!!p12 && p12.n === 2 && p12.ten === 'Nhân viên Mười Hai' && !P.some((x) => x.g === '913'), `L8f. ô Nhân viên có người chỉ còn ca nghỉ hẳn chưa chọn (2 việc); ca đã chọn không tính (${J(p12)})`);
  // KHÔNG SÓT: tổng chỗ phải chọn của các trang ngày (Cần · N = chỗ chưa chọn + ca nghỉ hẳn chưa chọn) = tổng ở thẻ (chỗ chưa chọn của dòng + định biên + ca nghỉ hẳn)
  const ngayCong = Qn.ngay.reduce((a, N) => a + (Number(N.t.n?.chon) || 0) + (Number(N.t.n?.nh) || 0), 0);
  const theCong = Qn.ngay.reduce((a, N) => a + N.dong.reduce((b, z) => b + z.x.cho.filter((q) => !q.xong).length, 0) + N.db.filter((y) => !y.db.ok).length, 0) + Dn.nhChua;
  ok(ngayCong === theCong && ngayCong > 0, `L8g. không sót: trang ngày cộng lại ${ngayCong} = thẻ ${theCong}`);
  eq(hopLoai(Qn, 'nghi'), hopLoai(Q, 'nghi'), 'L8h. ca nghỉ hẳn không vào hộp gửi máy (không phải việc máy)'); }

// ---- L11. sổ máy còn việc cũ CÙNG KHOÁ mà KHÁC nội dung (Chốt ngày rồi Mở lại ngày, anh đổi cách chọn) → không gửi sớm, để Chốt ngày (rà soát 31/12 lần 2):
//      app_bln_sua_som không huỷ được việc cũ (không có p_xoa) — việc mới bị chỉ mục hrm_sua_so_k_con bỏ qua và máy làm việc CŨ. Chốt ngày (goiChot) huỷ được.
{ const kP = khoaBuCa(rCa, true), dCa = dongOf(Q, rCa).dong, dHo = dongOf(Q, rHo).dong, M2 = new Map(MUC); M2.set(D1, { ...MUC.get(D1), may: { tong: 1 } });
  const cuCa = (o = {}) => ({ id: 11, k: boCa.k, loai: 'gio', nguon: 'ca', e: 903, ma: '903', ngay: D1, ca: 'Chiều', cs: 'HS', tien: 200000, trang: 'cho', som: false,
    gio: { ...boCa.gio, phat: false }, dong: dCa, ...o });
  const cuX2 = (o = {}) => ({ id: 21, k: 'x2:71', loai: 'cong', nguon: 'x2', e: 907, ma: '907', ten: 'Nhân viên Bảy', ngay: D1, ca: 'Tối', cs: 'LHP', tien: 120000, gc: 'ghi chú thử',
    trang: 'da_lam', som: false, dong: dHo, ...o });
  const chay = (duyet, may, k) => { const cx = ctxOf(duyet), doc = { may, khoa: [], ls: [] };
    const Qx = quetLoai({ B, ctx: cx, tt: M2, T: TT(cx), ds: DS, homNay: HOM, docs: new Map([[D1, doc]]) });
    return { H: hopLoai(Qx, k), S: suaSom({ d: D1, rows: rowsOf(D1), ctx: cx(D1), doc }), G: goiSuaSom({ d: D1, rows: rowsOf(D1), ctx: cx(D1), doc }) }; };
  const xungCua = (H, r) => H.xam.filter((x) => x.r === r && x.ly === SUA_SOM_XUNG).length;
  // a) Chốt ngày trước: Máy bù cả ca KHÔNG phạt (việc cũ còn Chờ máy làm) · Mở lại ngày, anh đổi sang CÓ phạt quên
  const a = chay(new Set([kP]), [cuCa()], 'ca_hrm');
  ok(!a.S.ds.some((y) => y.r === rCa) && J(a.S.xung.map((y) => [y.r === rCa, y.dong, y.ly])) === J([[true, dCa, SUA_SOM_XUNG]]) && J(a.G) === J(a.S.ds),
    `L11a. sổ còn việc bù cả ca cũ (không phạt) → không mời gửi sớm, ghi lý do; trang ngày dùng cùng phép tính (${J(a.S.xung.map((y) => y.dong))})`);
  ok(a.H.n === 0 && !a.H.ngay.length && xungCua(a.H, rCa) === 1, `L11b. hộp Cho máy sửa cả loạt: không mời, dòng xám có lý do (${J(a.H.xam.map((x) => x.ly))})`);
  // b) việc cũ máy đã làm xong (Đã sửa trên HRM) với tiền x2 cũ 120.000 · bây giờ x2 99.000 → cũng để Chốt ngày (máy Hoàn lại phiếu cũ rồi lập phiếu mới)
  const b = chay(new Set(), [cuX2()], 'nghi');
  ok(!b.H.ngay.some((N) => N.ds.some((y) => y.r === rHo)) && xungCua(b.H, rHo) === 1 && b.H.n === 1 && b.H.ngay[0].ds[0].r === rNghi,
    `L11c. phiếu x2 cũ đã làm, tiền khác → không mời; dòng khác của ngày vẫn mời (${J(b.H.ngay.map((N) => N.ds.map((y) => y.r.code)))})`);
  // c) việc cũ CÙNG nội dung (đã Chờ máy làm từ lần trước) → không mời lại, không xám (không có gì mới)
  const c = chay(new Set([kP]), [cuCa({ gio: { ...boCa.gio, phat: true } })], 'ca_hrm');
  ok(c.H.n === 0 && !c.S.xung.length && !xungCua(c.H, rCa) && !c.S.ds.some((y) => y.r === rCa), `L11d. việc cũ cùng nội dung → không mời, không xám (${J(c.S)})`);
  // d) việc cũ đã Hoàn lại (không còn trong sổ đang chạy) mà nội dung khác → gửi sớm được như thường (chỉ mục không chặn)
  const d = chay(new Set(), [cuX2({ trang: 'da_hoan' })], 'nghi');
  ok(d.H.n === 2 && d.H.ngay[0].ds.some((y) => y.r === rHo) && !xungCua(d.H, rHo) && !d.S.xung.length, `L11e. việc cũ đã Hoàn lại → mời bình thường (${J(d.H.ngay.map((N) => N.ds.map((y) => y.r.code)))})`);
  // e) không có sổ cũ → như trước
  const e = chay(new Set([kP]), [], 'ca_hrm');
  ok(e.H.n === 1 && e.H.ngay[0].ds[0].r === rCa && !e.S.xung.length, 'L11f. không có việc cũ → mời như trước'); }

// ---- L12. dòng máy đã nhận việc (khoá — Sửa các dòng đã chọn / Cho máy sửa cả loạt): không còn ở "Máy làm sau khi Chốt ngày" mà ở "Đã khớp / không phải làm";
//      ô Nhân viên không đếm; bảng "máy tự bù giờ" bỏ dòng đó (máy đã nhận việc rồi) — rà soát 31/12 lần 2
{ const dn = dongOf(Q, rNghi).dong, dq = dongOf(Q, rQuen).dong;
  const docs = new Map([[D1, { khoa: [{ dong: dn, ks: ['blb:20261207:1'] }, { dong: dq, ks: ['blb:20261207:2'] }], ls: [],
    may: [{ id: 1, k: 'tru:12', loai: 'tru', nguon: 'tru', ngay: D1, ca: 'Tối', cs: 'LHP', tien: 115000, trang: 'cho', som: true, dong: dn },
      { id: 2, k: vQuen.k, loai: 'gio', nguon: 'quen', ngay: D1, ca: 'Sáng', cs: 'ĐK', tien: 20000, gio: vQuen.gio, trang: 'cho', som: true, dong: dq }] }]]);
  const Q2 = quet(new Set(), docs), D = demLoai(Q2, { can: CAN_GHEP });
  eq(tenDs(dsLoai(Q2, 'nghi', { sub: 'may' })), ['07:907', '08:909'], 'L12a. Máy làm sau khi Chốt ngày: bỏ dòng máy đã nhận việc');
  eq(tenDs(dsLoai(Q2, 'nghi', { sub: 'xong' })), ['07:911', '07:906'], 'L12b. dòng máy đã nhận việc sang Đã khớp / không phải làm');
  ok(J(D.nghiSub) === J({ chon: 1, may: 2, xong: 2 }) && D.nghi === 3 && D.gioMay === 0, `L12c. số trên nút: Nghỉ & x2 3, bảng máy tự bù giờ 0 (${J(D)})`);
  ok(!nguoiLoai(Q2, { can: CAN_GHEP }).some((p) => p.g === '906' || p.g === '908'), 'L12d. ô Nhân viên không đếm việc máy đã nhận');
  eq(gioMayDs(Q2), [], 'L12e. bảng máy tự bù giờ: không còn dòng máy đã nhận việc');
  eq(dsLoai(Q2, 'nghi', { sub: 'may' })[0].doc?.may?.length, 2, 'L12f. danh sách kèm sổ máy của ngày (để ghi trạng thái việc máy)'); }

// ---- L13–L16 (rà soát 31/12 lần 3): xếp dòng theo TỪNG VIỆC so với sổ máy — đúng cách Chốt ngày sẽ làm (goiChot), không theo dấu khoá của cả dòng
{ const dn = dongOf(Q, rNghi).dong, dh = dongOf(Q, rHo).dong, dq = dongOf(Q, rQuen).dong, dp = dongOf(Q, rPhat).dong, M2 = new Map(MUC); M2.set(D1, { ...MUC.get(D1), may: { tong: 1 } });
  const so = (o = {}) => ({ id: 31, k: 'x2:71', loai: 'cong', nguon: 'x2', e: 907, ma: '907', ten: 'Nhân viên Bảy', ngay: D1, ca: 'Tối', cs: 'LHP', tien: 99000, gc: 'ghi chú thử', trang: 'cho', som: true, dong: dh, ...o });
  const chay = (doc, mc = M2) => { const cx = ctxOf(new Set()), Qx = quetLoai({ B, ctx: cx, tt: mc, T: TT(cx), ds: DS, homNay: HOM, docs: doc ? new Map([[D1, { ls: [], khoa: [], may: [], ...doc }]]) : null });
    return { Qx, S: doc ? suaSom({ d: D1, rows: rowsOf(D1), ctx: cx(D1), doc: { ls: [], khoa: [], may: [], ...doc } }) : null }; };
  const sub = (Qx, s) => tenDs(dsLoai(Qx, 'nghi', { sub: s })).filter((t) => t.startsWith('07:'));
  // L13. dòng khoá, máy đã nhận việc x2 cũ 120.000 (chưa làm) mà nay x2 99.000 → không gửi sớm được; lý do: Mở lại dòng để huỷ việc cũ (máy sắp làm số cũ)
  { const { Qx, S } = chay({ khoa: [{ dong: dh, ks: [] }], may: [so({ tien: 120000 })] }), H = hopLoai(Qx, 'nghi');
    ok(J(S.xung.map((y) => [y.r === rHo, y.ly])) === J([[true, SUA_SOM_XUNG_SAP]]) && !S.ds.some((y) => y.r === rHo), `L13a. dòng khoá, việc cũ máy chưa làm, số đã đổi → lý do Mở lại dòng (${J(S.xung.map((y) => y.ly))})`);
    ok(H.xam.some((x) => x.r === rHo && x.ly === SUA_SOM_XUNG_SAP), `L13b. hộp Cho máy sửa cả loạt ghi xám đúng lý do (trước: bỏ hẳn dòng khoá) (${J(H.xam.map((x) => [x.r.code, x.ly]))})`);
    const z = dongOf(Qx, rHo);
    ok(sub(Qx, 'may').includes('07:907') && !sub(Qx, 'xong').includes('07:907') && z.vt?.get('x2:71')?.tt === 'doi' && z.vt.get('x2:71').s?.tien === 120000,
      `L13c. dòng khoá mà việc đã đổi số → ở "Máy làm sau khi Chốt ngày" (Chốt ngày huỷ / hoàn lại rồi làm lại), việc ghi "đổi" kèm dòng sổ cũ (${J(sub(Qx, 'may'))} · ${J(z.vt && [...z.vt])})`);
    ok(nguoiLoai(Qx, { can: [] }).some((p) => p.g === '907'), 'L13d. ô Nhân viên đếm việc này'); }
  // L13e. việc cũ ĐÃ LÀM (máy đã sửa HRM), số đổi → lý do chung "để Chốt ngày" (Mở lại dòng không huỷ được việc đã làm)
  { const { S } = chay({ khoa: [{ dong: dh, ks: [] }], may: [so({ tien: 120000, trang: 'da_lam' })] });
    ok(J(S.xung.map((y) => y.ly)) === J([SUA_SOM_XUNG]), `L13e. việc cũ đã làm → lý do để Chốt ngày (${J(S.xung.map((y) => y.ly))})`); }
  // L14. ngày Mở lại sau Chốt ngày: việc lần trước máy ĐÃ LÀM, cùng số → Chốt ngày không làm gì nữa → "Đã khớp / không phải làm" (trước: "Máy làm sau khi Chốt ngày")
  { const { Qx } = chay({ may: [so({ som: false, trang: 'da_lam' })] }), z = dongOf(Qx, rHo);
    ok(!sub(Qx, 'may').includes('07:907') && sub(Qx, 'xong').includes('07:907') && z.vt?.get('x2:71')?.tt === 'so' && !z.conMay,
      `L14a. việc đã làm lần Chốt ngày trước, cùng số → Đã khớp (${J(sub(Qx, 'xong'))})`); }
  // L14b. việc lần trước còn Chờ (chưa giao máy sớm) → máy làm khi Chốt ngày → "Máy làm sau khi Chốt ngày"
  { const { Qx } = chay({ may: [so({ som: false })] }), z = dongOf(Qx, rHo);
    ok(sub(Qx, 'may').includes('07:907') && z.vt?.get('x2:71')?.tt === 'cho' && z.conMay, `L14b. việc chờ Chốt ngày → Máy làm (${J(z.vt && [...z.vt])})`); }
  // L14c. dòng khoá (máy nhận việc trừ sớm) mà còn việc chỉ Chốt ngày mới làm (bù giờ quên check out chưa vào sổ) → vẫn "Máy làm…", bảng máy tự bù giờ vẫn có dòng
  { const { Qx } = chay({ khoa: [{ dong: dq, ks: [] }], may: [so({ id: 41, k: 'tru:99', loai: 'tru', nguon: 'tru', e: 908, tien: 5000, dong: dq })] });
    const D = demLoai(Qx, { can: [] }), z = dongOf(Qx, rQuen);
    ok(z.khoa && z.buGio.length === 1 && D.gioMay === 1 && gioMayDs(Qx).length === 1 && z.vt?.get(vQuen.k)?.tt === 'moi',
      `L14c. dòng khoá còn bù giờ chờ Chốt ngày → bảng máy tự bù giờ có dòng (${J({ buGio: z.buGio.length, gioMay: D.gioMay })})`); }
  // L14d. ngày chưa đọc được sổ (có việc trong sổ mà chưa nạp) → như trước: dòng có việc máy ở "Máy làm…"
  { const { Qx } = chay(null), z = dongOf(Qx, rHo);
    ok(sub(Qx, 'may').includes('07:907') && z.vt === null && z.conMay, 'L14d. chưa đọc sổ → xếp như trước (Máy làm…)'); }
  // L14e. ngày không có việc nào trong sổ (không cần đọc) → như trước
  { const { Qx } = chay(null, MUC), z = dongOf(Qx, rHo);
    ok(sub(Qx, 'may').includes('07:907') && z.vt?.get('x2:71')?.tt === 'moi' && z.conMay, `L14e. sổ trống → việc mới, Máy làm (${J(z.vt && [...z.vt])})`); }
  // L15. dòng khoá mà có chỗ mới cần chọn (file HRM mới) → hộp ghi xám "Mở lại dòng" (nút chọn bị khoá), không đếm vào "còn chỗ chưa chọn — chọn ở danh sách"
  { const { Qx } = chay({ khoa: [{ dong: dp, ks: [] }], may: [] }), H = hopLoai(Qx, 'phat');
    ok(H.xam.some((x) => x.r === rPhat && x.ly === HOP_KHOA_CHON) && H.chua === 0, `L15. dòng khoá còn chỗ chọn → xám, lý do Mở lại dòng (${J({ chua: H.chua, xam: H.xam.map((x) => [x.r.code, x.ly]) })})`); }
  // L16. dòng khoá có việc MỚI chưa vào sổ (việc cũ đã huỷ) → hộp mời như "Sửa các dòng đã chọn" của trang ngày (trước: bỏ hẳn dòng khoá)
  { const { Qx, S } = chay({ khoa: [{ dong: dh, ks: [] }], may: [so({ trang: 'huy' })] }), H = hopLoai(Qx, 'nghi');
    ok(S.ds.some((y) => y.r === rHo) && H.ngay.some((N) => N.ds.some((y) => y.r === rHo)), `L16. dòng khoá có việc mới → hộp mời giống trang ngày (${J(H.ngay.map((N) => N.ds.map((y) => y.r.code)))})`); } }

// ---- L17–L19 (rà soát lần 4): việc máy LỖI · lý do Mở lại dòng chỉ cho dòng còn khoá · việc trong sổ mà dòng nay không cần
{ const dn = dongOf(Q, rNghi).dong, dh = dongOf(Q, rHo).dong, dq = dongOf(Q, rQuen).dong, M2 = new Map(MUC); M2.set(D1, { ...MUC.get(D1), may: { tong: 1 } });
  const so = (o = {}) => ({ id: 31, k: 'x2:71', loai: 'cong', nguon: 'x2', e: 907, ma: '907', ten: 'Nhân viên Bảy', ngay: D1, ca: 'Tối', cs: 'LHP', tien: 99000, gc: 'ghi chú thử', trang: 'cho', som: true, dong: dh, ...o });
  const chay = (doc) => { const cx = ctxOf(new Set()), dc = { ls: [], khoa: [], may: [], ...doc }, Qx = quetLoai({ B, ctx: cx, tt: M2, T: TT(cx), ds: DS, homNay: HOM, docs: new Map([[D1, dc]]) });
    return { Qx, S: suaSom({ d: D1, rows: rowsOf(D1), ctx: cx(D1), doc: dc }), H: (k) => hopLoai(Qx, k) }; };
  const sub = (Qx, s) => tenDs(dsLoai(Qx, 'nghi', { sub: s })).filter((t) => t.startsWith('07:'));
  const ids = (L) => (L || []).map((s) => s.id).join();
  // L17. việc máy LỖI cùng số (Chốt ngày để nguyên, máy không tự làm lại — Chủ bấm Thử lại): dòng ở "Máy làm sau khi Chốt ngày", đếm ở nút phần + ô Nhân viên
  //      (trước: xếp như máy đã làm → "Đã khớp / không phải làm", không đếm)
  for (const [ten, doc] of [['ngày Mở lại, việc Chốt ngày lỗi (dòng không khoá)', { may: [so({ trang: 'loi', som: false, loi: 'HRM báo lỗi' })] }],
    ['việc gửi sớm lỗi (dòng khoá)', { khoa: [{ dong: dh, ks: [] }], may: [so({ trang: 'loi', loi: 'HRM báo lỗi' })] }]]) {
    const { Qx, S, H } = chay(doc), z = dongOf(Qx, rHo), D = demLoai(Qx, { can: [] }), mayAll = tenDs(dsLoai(Qx, 'nghi', { sub: 'may' }));
    ok(z.vt?.get('x2:71')?.tt === 'loi' && z.loi === true && z.conMay && !z.conViec && sub(Qx, 'may').includes('07:907') && !sub(Qx, 'xong').includes('07:907'),
      `L17a. ${ten}: việc lỗi → "Máy làm…" (${J({ tt: z.vt?.get('x2:71')?.tt, loi: z.loi, may: sub(Qx, 'may'), xong: sub(Qx, 'xong') })})`);
    ok(D.nghiSub.may === mayAll.length && mayAll.includes('07:907') && nguoiLoai(Qx, { can: [] }).some((p) => p.g === '907'), `L17b. ${ten}: đếm ở nút phần + ô Nhân viên (${J(D.nghiSub)})`);
    ok(!S.ds.some((y) => y.r === rHo) && !S.xung.some((y) => y.r === rHo) && !H('nghi').ngay.some((N) => N.ds.some((y) => y.r === rHo)), `L17c. ${ten}: không mời gửi sớm lại việc lỗi`); }
  // L17d. hoàn lại LỖI của việc dòng nay không còn (phiếu trừ cũ) — Chốt ngày để nguyên, chỉ Thử lại → dòng chưa xong phần máy, ô Xử lý ghi riêng (z.loiS), không vào z.bo
  { const { Qx } = chay({ may: [so({ trang: 'da_lam', som: false }), so({ id: 41, k: 'tru:99', loai: 'tru', nguon: 'tru', tien: 5000, trang: 'loi_xoa', som: false, loi: 'HRM báo lỗi' })] }), z = dongOf(Qx, rHo);
    ok(z.loi === true && ids(z.loiS) === '41' && !ids(z.bo) && z.vt?.get('x2:71')?.tt === 'so' && sub(Qx, 'may').includes('07:907'),
      `L17d. hoàn lại lỗi của việc không còn ở dòng → "Máy làm…", ghi riêng (${J({ loi: z.loi, loiS: ids(z.loiS), bo: ids(z.bo), tt: z.vt?.get('x2:71')?.tt })})`); }
  // L17e. việc lỗi cũ đã có việc mới cùng khoá (hoàn lại lỗi, rồi máy lập lại) → vẫn ghi việc lỗi cũ (như mục Việc máy lỗi của trang ngày)
  { const { Qx } = chay({ may: [so({ id: 51, tien: 120000, trang: 'loi_xoa', som: false, loi: 'HRM báo lỗi' }), so({ id: 52, trang: 'da_lam', som: false })] }), z = dongOf(Qx, rHo);
    ok(z.loi === true && ids(z.loiS) === '51' && z.vt?.get('x2:71')?.s?.id === 52 && sub(Qx, 'may').includes('07:907'), `L17e. việc lỗi cũ cùng khoá → ghi riêng (${J({ loiS: ids(z.loiS), s: z.vt?.get('x2:71')?.s?.id })})`); }
  // L17f. bù giờ (quên check out) máy làm lỗi, cùng số → không vào bảng "máy tự bù giờ" (Chốt ngày không làm lại), dòng ghi lỗi
  { const { Qx } = chay({ may: [{ id: 61, k: vQuen.k, loai: 'gio', nguon: 'quen', e: 908, ma: '908', ngay: D1, ca: 'Sáng', cs: 'ĐK', tien: 20000, gio: vQuen.gio, trang: 'loi', som: false, loi: 'HRM báo lỗi', dong: dq }] });
    const z = dongOf(Qx, rQuen), D = demLoai(Qx, { can: [] });
    ok(z.vt?.get(vQuen.k)?.tt === 'loi' && z.loi === true && !z.buGio.length && D.gioMay === 0 && !gioMayDs(Qx).length, `L17f. bù giờ lỗi → không vào bảng máy tự bù giờ (${J({ tt: z.vt?.get(vQuen.k)?.tt, buGio: z.buGio.length, gioMay: D.gioMay })})`); }
  // L17g. việc lỗi mà số nay khác → Chốt ngày hoàn lại rồi làm lại ('doi', như trước) — không ghi lỗi riêng
  { const { Qx } = chay({ may: [so({ tien: 120000, trang: 'loi', som: false, loi: 'HRM báo lỗi' })] }), z = dongOf(Qx, rHo);
    ok(z.vt?.get('x2:71')?.tt === 'doi' && z.loi === false && !ids(z.loiS) && z.conViec, `L17g. việc lỗi số khác → 'doi' (${J({ tt: z.vt?.get('x2:71')?.tt, loi: z.loi })})`); }
  // L18. sổ còn việc gửi sớm CHƯA LÀM khác số ở dòng KHÔNG khoá (Chốt ngày đã bỏ khoá mọi dòng rồi Mở lại ngày) → lý do "để Chốt ngày":
  //      dòng không khoá thì không có nút Mở lại dòng, máy chủ cũng không cho (app_bln_dong_mo đòi dòng khoá); dòng khoá vẫn "Mở lại dòng" (L13a)
  { const { S, H } = chay({ may: [so({ tien: 120000 })] });
    ok(J(S.xung.map((y) => [y.r === rHo, y.ly])) === J([[true, SUA_SOM_XUNG]]), `L18a. dòng không khoá → lý do để Chốt ngày (${J(S.xung.map((y) => y.ly === SUA_SOM_XUNG_SAP ? 'SAP' : 'XUNG'))})`);
    ok(H('nghi').xam.some((x) => x.r === rHo && x.ly === SUA_SOM_XUNG) && !H('nghi').xam.some((x) => x.ly === SUA_SOM_XUNG_SAP), 'L18b. hộp Cho máy sửa cả loạt: cùng lý do để Chốt ngày'); }
  // L19. việc trong sổ mà dòng nay không cần (z.bo — ô Xử lý ghi "không còn cần: sau khi Chốt ngày máy huỷ / hoàn lại"): máy đã làm / đã nhận sớm → ghi;
  //      việc chỉ chờ Chốt ngày (chưa gửi máy) → Chốt ngày huỷ êm, không ghi
  { const cu = (o) => so({ id: 71, k: 'x2:99', tien: 50000, dong: dn, e: 906, ma: '906', ten: 'Nhân viên Sáu', ...o });
    const za = dongOf(chay({ may: [cu({ trang: 'da_lam', som: false })] }).Qx, rNghi), zb = dongOf(chay({ may: [cu({ trang: 'cho', som: false })] }).Qx, rNghi);
    const zc = dongOf(chay({ may: [cu({ trang: 'cho', som: true })] }).Qx, rNghi);
    ok(ids(za.bo) === '71' && za.conViec, `L19a. việc máy đã làm mà dòng nay không cần → ghi (${ids(za.bo)})`);
    ok(!ids(zb.bo), `L19b. việc chỉ chờ Chốt ngày → không ghi (${ids(zb.bo)})`);
    ok(ids(zc.bo) === '71', `L19c. việc gửi sớm còn chờ (máy có thể làm trước Chốt ngày) → ghi (${ids(zc.bo)})`); } }

// ---- L20–L24 (rà soát lần 5): việc máy lỗi xếp theo việc dòng NAY còn muốn — chỉ việc lỗi anh phải làm mới ở "Máy làm…" / khung Việc máy lỗi / ô Nhân viên
{ const dh = dongOf(Q, rHo).dong, dq = dongOf(Q, rQuen).dong, M2 = new Map(MUC); M2.set(D1, { ...MUC.get(D1), may: { tong: 1 } });
  const so = (o = {}) => ({ id: 31, k: 'x2:71', loai: 'cong', nguon: 'x2', e: 907, ma: '907', ten: 'Nhân viên Bảy', ngay: D1, ca: 'Tối', cs: 'LHP', tien: 99000, gc: 'ghi chú thử', trang: 'loi', som: false, loi: 'HRM báo lỗi', dong: dh, ...o });
  const soQ = (o = {}) => ({ id: 61, k: vQuen.k, loai: 'gio', nguon: 'quen', e: 908, ma: '908', ngay: D1, ca: 'Sáng', cs: 'ĐK', tien: 20000, gio: vQuen.gio, trang: 'loi', som: false, loi: 'HRM báo lỗi', dong: dq, ...o });
  const chay = (doc, duyet = new Set()) => { const cx = ctxOf(duyet), dc = { ls: [], khoa: [], may: [], ...doc };
    return quetLoai({ B, ctx: cx, tt: M2, T: TT(cx), ds: DS, homNay: HOM, docs: new Map([[D1, dc]]) }); };
  const loiId = (Qx) => loiDs(Qx).map((y) => `${y.s.id}:${y.cach}`).join();
  // L20. (lỗi lần 4) bù giờ máy làm lỗi mà anh đã BỎ TÍCH ô bù giờ: Chốt ngày giữ việc lỗi, việc đó dòng không cần nữa → KHÔNG khuyên Thử lại (máy làm ngược ý anh),
  //      không vào khung Việc máy lỗi, không đếm ở ô Nhân viên (trước: dòng ghi lỗi, "Chủ bấm Thử lại", người đếm 1 việc)
  { const Qx = chay({ may: [soQ()] }, new Set([khoaBoTich(D1, vQuen.k)])), z = dongOf(Qx, rQuen);
    ok(z.cach?.get('61') === 'khong' && z.loi === false && !loiId(Qx) && !nguoiLoai(Qx, { can: [] }).some((p) => p.g === '908'),
      `L20. bù giờ lỗi đã bỏ tích → 'khong', không phải làm gì (${J({ cach: z.cach?.get('61'), loi: z.loi, loiDs: loiId(Qx), nguoi: nguoiLoai(Qx, { can: [] }).map((p) => p.g) })})`); }
  // L20b. còn tích, cùng số → 'thu' (Chủ bấm Thử lại), có ở khung Việc máy lỗi, người đếm 1 việc
  { const Qx = chay({ may: [soQ()] }), z = dongOf(Qx, rQuen), y = loiDs(Qx)[0];
    ok(z.cach?.get('61') === 'thu' && z.loi === true && loiId(Qx) === '61:thu' && y?.z === z && y?.g === '908' && nguoiLoai(Qx, { can: [] }).find((p) => p.g === '908')?.n === 1,
      `L20b. bù giờ lỗi còn tích → 'thu', khung Việc máy lỗi + ô Nhân viên (${J({ cach: z.cach?.get('61'), loiDs: loiId(Qx), n: nguoiLoai(Qx, { can: [] }).find((p) => p.g === '908')?.n })})`); }
  // L21. bù giờ lỗi mà dòng nay cần giờ KHÁC: Chốt ngày giữ việc cũ, không làm số mới → 'cu' (anh sửa tay trên HRM), không Thử lại
  { const Qx = chay({ may: [soQ({ gio: { ...vQuen.gio, gio: '12:00' } })] }), z = dongOf(Qx, rQuen);
    ok(z.cach?.get('61') === 'cu' && z.loi === true && loiId(Qx) === '61:cu', `L21. bù giờ lỗi số cũ → 'cu' (${J({ cach: z.cach?.get('61'), loiDs: loiId(Qx) })})`); }
  // L22. hoàn lại LỖI của việc dòng nay lại cần đúng như cũ → 'xem' (Thử lại là máy xoá việc đó trên HRM) — vẫn là việc anh phải xem
  { const Qx = chay({ may: [so({ trang: 'loi_xoa' })] }), z = dongOf(Qx, rHo);
    ok(z.vt?.get('x2:71')?.tt === 'loi' && z.cach?.get('31') === 'xem' && z.loi === true && loiId(Qx) === '31:xem', `L22. hoàn lại lỗi, dòng lại cần → 'xem' (${J({ tt: z.vt?.get('x2:71')?.tt, cach: z.cach?.get('31'), loiDs: loiId(Qx) })})`); }
  // L23. việc lỗi của dòng nay KHÔNG CÒN trên bảng (người đã ghép mã khác / ca đã bỏ — khoá dòng trong sổ không khớp dòng nào): vẫn ở khung Việc máy lỗi (z = null,
  //      người theo mã trong sổ) và ô Nhân viên (trước: không hiện ở đâu)
  { const mo = so({ id: 81, k: 'tru:55', loai: 'tru', nguon: 'tru', e: 999, emp: 999, ma: '999', ten: 'Nhân viên Chín Chín', tien: 30000, trang: 'loi_xoa', dong: '999||LHP|Tối|nghi' });
    const Qx = chay({ may: [mo] }), y = loiDs(Qx).find((q) => q.s.id === 81), p = nguoiLoai(Qx, { can: [] }).find((q) => q.g === '999');
    ok(y && y.cach === 'thu' && y.z === null && y.g === '999' && p?.n === 1 && loiDs(Qx, { ai: '999' }).length === 1 && !loiDs(Qx, { ai: '907' }).length,
      `L23. việc lỗi mồ côi → khung Việc máy lỗi + ô Nhân viên, lọc theo người (${J({ y: y && [y.cach, y.g, y.z], p })})`); }
  // L24. việc lỗi Chốt ngày hoàn lại (số nay khác — 'hoan') không phải việc anh làm: không ở khung Việc máy lỗi, dòng không ghi lỗi
  { const Qx = chay({ may: [so({ tien: 120000 })] }), z = dongOf(Qx, rHo);
    ok(z.cach?.get('31') === 'hoan' && z.loi === false && !loiId(Qx), `L24. việc lỗi Chốt ngày hoàn lại → không ở khung lỗi (${J({ cach: z.cach?.get('31'), loi: z.loi, loiDs: loiId(Qx) })})`); }
  // L25 (rà soát lần 6 — N2). khoá dòng ghi trong sổ trống (sổ thời Chốt tuần) / cũ (dòng đổi ca sau lúc gửi máy) mà việc lỗi vẫn là việc của dòng (theo khoá việc):
  //      khung Việc máy lỗi gắn đúng dòng (trước: "dòng này nay không còn trên bảng") và ô Nhân viên đếm 1 việc (trước: 2 — một lần ở dòng, một lần như việc mồ côi)
  for (const [ten, dg] of [['khoá dòng trống', null], ['khoá dòng cũ', '907||LHP|Sáng|lam']]) {
    const Qx = chay({ may: [so({ dong: dg })] }), z = dongOf(Qx, rHo), y = loiDs(Qx).find((q) => q.s.id === 31), p = nguoiLoai(Qx, { can: [] }).find((q) => q.g === '907');
    ok(z.loi === true && y?.cach === 'thu' && y?.z === z && p?.n === 1, `L25. ${ten}: việc lỗi gắn đúng dòng, ô Nhân viên đếm 1 (${J({ z: y?.z ? y.z.r.code : null, n: p?.n })})`); }
  { const Qx = chay({ may: [soQ({ dong: null })] }), z = dongOf(Qx, rQuen), y = loiDs(Qx).find((q) => q.s.id === 61), p = nguoiLoai(Qx, { can: [] }).find((q) => q.g === '908');
    ok(z.loi === true && y?.z === z && p?.n === 1, `L25b. bù giờ lỗi khoá dòng trống: gắn đúng dòng, đếm 1 (${J({ z: y?.z ? y.z.r.code : null, n: p?.n })})`); } }

console.log(hong.length ? `HỎNG ${hong.length}/${n}:\n- ${hong.join('\n- ')}` : `ĐẠT ${n}/${n} ý`);
process.exit(hong.length ? 1 : 0);
