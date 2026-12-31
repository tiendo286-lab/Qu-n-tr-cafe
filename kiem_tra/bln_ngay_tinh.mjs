// Bài thử hàm thuần docs/js/bln_ngay_tinh.js (Chốt lương theo ngày — phép tính trang ngày, Task 3). Mã, tên, số tiền đều giả.
// Chạy: node kiem_tra/bln_ngay_tinh.mjs
import './_dem_jsc.js';   // jsc không có console / process
import {
  GIO_HOI, dongKhoa, khoaTuSua, khoaGiuPhat, khoaGoLich, khoaPhieuGiu, khoaKhongTm, khoaBoTich, chuThieu, viecNgay, xuLy, ghiChu, tienTc, tienDong,
  nhomNgay, trangNgay, congNgay, soChot, goiChot, sauTinh, khoaBuCa,
  LOI_CAN, cachLoi, chuLoi, goMotPhan, loiNgay, mayDem, viecNgayTt, loiChot, fileSau, gioFile, tinhKhopOf,
} from '../docs/js/bln_ngay_tinh.js';
import { viecKieuB, viecBuCa } from '../docs/js/hrm_tuan_tinh.js';
import { soSauChot, tenViec } from '../docs/js/bln_sau_tinh.js';
import { khoaDuyet, khoaThu, khoaNghiViec, khoaThua, khoaChotHrm } from '../docs/js/bang_luong_ngay_tinh.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const J = (x) => JSON.stringify(x);
const eq = (a, b, m) => ok(J(a) === J(b), `${m} — được ${J(a)}, mong ${J(b)}`);
const D = '2026-12-07', HOM = '2026-12-19';
const KHOA_MAY_CHU = /^[a-z0-9]{1,6}(:[0-9]{1,12}){1,4}$/;   // app_bc_hrm_xong chỉ nhận khoá dạng này
const W0 = (o = {}) => ({ in: '06:45', out: '12:30', gio: 5.75, luong: 115000, muc: 20000, phat: 0, cong: 0, tru: 0, ...o });
const H0 = (o = {}) => ({ cs: 'LHP', ten: 'Ca Sáng', vao: '06:44', ra: '12:31', gio: 5.75, luong: 115000, phat: 0, pc: 0, cong: 0, tru: 0, tu: 0, qi: 0, qo: 0, tg: '06:45 - 12:30', ps: false, thuc: 115000, ...o });
const HT = (o = {}) => ({ cs: '', ten: '', vao: '', ra: '', gio: 0, luong: null, phat: 0, pc: 0, cong: 0, tru: 0, tu: 0, qi: 0, qo: 0, khongCa: true, ...o });   // như hrmTrong của bangLuongNgay
const WN = (o = {}) => ({ in: '', out: '', gio: 0, luong: null, muc: null, phat: 0, cong: 0, tru: 0, ...o });   // web của dòng nghỉ / khoản
// một dòng như bangLuongNgay trả về (mặc định: ca Sáng LHP, hai bên khớp)
const R = (o = {}) => ({ e: 901, code: '901', name: 'Nhân viên Một', d: D, cs: 'LHP', ca: 'Sáng', kieu: 'lam', r: 501, nhan: [], hrmVi: '', lech: [], lechP: [], ghi: [], items: [], web: W0(), hrm: H0(), tt: 'khop', ...o });
const job = (o = {}) => ({ k: 'x2:71', loai: 'cong', nguon: 'x2', e: 901, ma: '901', ten: 'Nhân viên Một', d: D, ca: 'Sáng', cs: 'LHP', tien: 99000, gc: 'ghi chú thử', ...o });
const C0 = (o = {}) => ({ duyet: new Set(), boTich: new Set(), viec: [], bo: [], khop: [], d: D, ...o });
const chu = (x) => x.nut.map((b) => b.chu);
// dòng lệch giờ tính lương (bangLuongNgay đặt r.gio khi |Δ| ≥ 0,5 giờ; đã Duyệt thì không đẩy chữ lệch)
const lechG = (gw, gh, duyet = false, o = {}) => { const k = khoaDuyet(901, D, 501, gh, gw), c = `Giờ tính lương lệch ${Math.abs(gw - gh)} giờ: web ${gw} · HRM ${gh}`;
  return R({ web: W0({ gio: gw, luong: gw * 20000 }), hrm: H0({ gio: gh, luong: gh * 20000 }), gio: { k, chu: c, duyet }, lech: duyet ? [] : [c], tt: duyet ? 'khop' : 'lech', ...o }); };

// ---- N1. chữ chấm công thiếu: đúng 3 chữ
eq(chuThieu({ vao: '06:55', ra: '' }, true), 'Thiếu check out', 'N1a. có giờ vào, không có giờ ra');
eq(chuThieu({ vao: '', ra: '' }, true), 'Thiếu chấm công', 'N1b. không có cả giờ vào lẫn giờ ra');
eq(chuThieu({ vao: '', ra: '22:00' }, true), 'Thiếu check in', 'N1c. có giờ ra, không có giờ vào');
eq(chuThieu({ vao: '06:55', ra: '12:30' }, true), '', 'N1d. đủ hai giờ → không thiếu');
eq(chuThieu(null, true), 'Thiếu chấm công', 'N1e. có lịch mà HRM không có dòng → Thiếu chấm công');
eq(chuThieu(HT(), false), '', 'N1f. HRM không có ca, không có lịch → trống');

// ---- N2. lệch giờ: dưới 0,5 khớp · 0,5 – dưới 2 giờ tự theo HRM (C) · từ 2 giờ phải chọn (B)
ok(GIO_HOI === 2, 'N2. GIO_HOI = 2 giờ');
{ const x = xuLy(R({ web: W0({ gio: 6, luong: 120000 }), hrm: H0({ gio: 5.6, luong: 111000 }) }), C0());
  ok(x.nhom === 'khop' && x.ly === '✓ Khớp' && x.cach === 'khop' && !x.nut.length && !x.tich.length && x.con === 0, `N2a. Δ0,4 giờ, tiền lệch 9.000 → khớp (${J(x)})`);
  ok(x.dich.gio === 5.6, 'N2a. dòng khớp: số đích theo HRM'); }
{ const x = xuLy(lechG(6, 4.5), C0());
  ok(x.nhom === 'c' && x.ly === 'Theo HRM · web ghi 6 giờ' && !x.nut.length && x.con === 0 && x.cach === 'tu_hrm' && x.dich.gio === 4.5, `N2b. Δ1,5 giờ → nhóm C, theo HRM (${J(x)})`); }
{ const r = lechG(6, 4), x = xuLy(r, C0());
  eq(x.nhom, 'b', 'N2c. Δ2 giờ → nhóm B');
  eq(chu(x), ['Theo HRM (Duyệt)', 'Anh tự sửa trên HRM'], 'N2c. hai nút');
  eq(x.nut.map((b) => b.k), [r.gio.k, khoaTuSua(r, 'gio')], 'N2c. khoá của hai nút');
  ok(x.chon === null && x.con === 1 && x.cach === '', 'N2c. chưa chọn'); }
{ const r = lechG(5.75, 3.75), x = xuLy(r, C0()); ok(x.nhom === 'b', 'N2d. Δ đúng 2,00 giờ (số lẻ) vẫn là nhóm B'); }
{ const r = lechG(6, 4, true), x = xuLy(r, C0({ duyet: new Set([r.gio.k]) }));
  ok(x.nhom === 'b' && x.chon?.chu === '✓ Theo HRM (Duyệt)' && x.cach === 'duyet' && x.con === 0 && !x.nut.length && x.dich.gio === 4, `N2e. đã Duyệt → ✓ Theo HRM (Duyệt), đích theo HRM (${J(x)})`); }
{ const r = lechG(6, 4), x = xuLy(r, C0({ duyet: new Set([khoaTuSua(r, 'gio')]) }));
  ok(x.chon?.chu === '✓ Anh tự sửa trên HRM' && x.cach === 'tu_sua' && x.dich.gio === 6, `N2f. Anh tự sửa trên HRM → đích theo web (${J(x)})`); }
{ const r = lechG(6, 4.5, false, { nhan: ['ft'] }); delete r.gio; r.lech = []; r.ghi = ['Lương tháng — chỉ đối chiếu có ca, không so giờ / tiền'];
  ok(xuLy(r, C0()).nhom === 'khop', 'N2g. lương tháng: không so giờ → khớp'); }

// ---- N3. việc máy (nhóm A): ô tích bật sẵn, bỏ tích = khoá blb
const rX2 = (o = {}) => R({ nhan: ['x2'], web: W0({ cong: 99000 }), items: [{ k: 'x2:71', loai: 'x2', cot: 'cong', tien: 99000, trang: 'chua' }],
  lechP: ['HRM chưa có phiếu cộng 99.000đ (x2)'], lechPK: ['x2:71'], ghi: ['Cộng x2 · 4,5 giờ = 99.000đ'], tt: 'phieu', ...o });
{ const x = xuLy(rX2(), C0({ viec: [job()] }));
  ok(x.nhom === 'a' && x.tich.length === 1 && x.tich[0].chu === 'Máy lập phiếu cộng 99.000đ' && x.tich[0].bat === true && x.tich[0].k === 'x2:71' && !x.nut.length && x.con === 0 && x.cach === 'may',
    `N3a. việc x2 99.000 → nhóm A, ô "Máy lập phiếu cộng 99.000đ" tích sẵn (${J(x)})`);
  ok(x.dich.cong === 99000, `N3b. số đích: cộng theo web (máy sẽ lập) (${J(x.dich)})`);
  const y = xuLy(rX2(), C0({ viec: [job()], boTich: new Set([khoaBoTich(D, 'x2:71')]) }));
  ok(y.tich[0].bat === false && y.nhom === 'a' && y.dich.cong === 0, `N3c. có khoaBoTich → bat false, đích giữ số HRM (${J(y)})`);
  ok(/^blb:20261207:\d{1,12}$/.test(khoaBoTich(D, 'x2:71')) && khoaBoTich(D, 'x2:71') !== khoaBoTich(D, 'x2:72') && khoaBoTich(D, 'x2:71') === khoaBoTich('2026-12-07', 'x2:71'),
    'N3d. khoá bỏ tích: blb:<ngày>:<số>, mỗi việc một khoá, gọi lại ra cùng khoá'); }
{ const r = { ...lechG(6, 4), nhan: ['x2'], items: rX2().items, lechP: rX2().lechP, lechPK: ['x2:71'] }, x = xuLy(r, C0({ viec: [job()] }));
  ok(x.nhom === 'b' && x.tich.length === 1 && x.tich[0].bat && x.con === 1, `N3e. dòng có cả việc A lẫn chỗ B → nhóm B, vẫn kèm ô tích (${J(x)})`); }
{ const rq = R({ hrm: H0({ vao: '06:55', ra: '', gio: 0, luong: 0 }), lech: ['Thiếu check out → HRM đang tính 0 giờ, mất 115.000đ — bổ sung giờ ra trên HRM'], tt: 'lech' });
  const vq = job({ k: 'gio:501:901', loai: 'gio', nguon: 'quen', tien: 20000, gio: { ben: 'ra', gio: '12:35', cu: '06:55', ca_hrm: 'Ca Sáng', tg: '06:45 - 12:30' } });
  const x = xuLy(rq, C0({ viec: [vq] }));
  ok(x.nhom === 'a' && x.tich[0]?.chu === 'Máy bù giờ ra 12:35 · giữ phạt 20.000đ' && x.dich.gio === 5.75, `N3f. Thiếu check out có việc bù giờ → "Máy bù giờ ra 12:35 · giữ phạt 20.000đ" (${J(x)})`);
  const y = xuLy(rq, C0());
  ok(y.nhom === 'b' && J(chu(y)) === J(['Anh tự sửa trên HRM']) && y.nut[0].k === khoaTuSua(rq, 'thieu') && /Thiếu check out/.test(y.ly), `N3g. Thiếu check out, máy không bù được → Anh tự sửa trên HRM (${J(y)})`);
  const z = xuLy(rq, C0({ bo: [{ k: 'gio:501:901', nguon: 'quen', e: 901, ma: '901', ten: '', d: D, ca: 'Sáng', cs: 'LHP', vi: 'Phiếu ca web chưa có giờ ra — máy không bù' }] }));
  ok(z.nhom === 'b' && J(chu(z)) === J(['Anh tự làm trên HRM']) && z.nut[0].k === khoaTuSua(rq, 'bo'), `N3h. việc máy bỏ qua → Anh tự làm trên HRM (${J(z)})`); }
{ const rn = R({ kieu: 'nghi', ly: 'nho_ql', nghiDuyet: true, cover: 12, nhan: ['nghi'], web: WN({ tru: 115000 }), hrm: HT({ tu: 200000, phat: 200000 }), items: [{ k: 'tru:12', loai: 'tru', cot: 'tru', tien: 115000, trang: 'chua' }],
    lechP: ['HRM chưa có phiếu trừ 115.000đ (nghỉ nhờ QL tìm)'], lechPK: ['tru:12'], lech: ['HRM tự phạt 200.000đ (Thiếu chấm công) mà web không phạt — xoá ca / xoá phạt trên HRM, hoặc ghi phạt trên web'], tt: 'lech' });
  const vt = job({ k: 'tru:12', loai: 'tru', nguon: 'tru', tien: 115000 }), vg = job({ k: 'go:12', loai: 'lich', nguon: 'go', tien: 200000 });
  const x = xuLy(rn, C0({ viec: [vt, vg] }));
  ok(x.nhom === 'a' && x.tich.length === 1 && J(x.tich[0].ks) === J(['tru:12', 'go:12']) && /Máy lập phiếu trừ 115\.000đ/.test(x.tich[0].chu) && /gỡ lịch Ca Sáng/.test(x.tich[0].chu) && x.con === 0,
    `N3i. phiếu trừ + gỡ lịch cùng dòng nghỉ → một ô tích chung (${J(x.tich)})`);
  ok(x.dich.tru === 115000 && x.dich.phat === 0, `N3j. đích: trừ theo web, phạt HRM được gỡ (${J(x.dich)})`); }
{ const x = xuLy(R({ items: [{ k: 'tc:901:20261207:501', loai: 'tc', cot: 'cong', tien: 12500, trang: 'chua' }], web: W0({ cong: 12500 }), lechP: ['HRM chưa có phiếu cộng 12.500đ (thông ca)'], lechPK: ['tc:901:20261207:501'], tt: 'phieu' }),
    C0({ viec: [job({ k: 'tc:901:20261207:501', nguon: 'tc', tien: 12500 })] }));
  ok(x.tich[0]?.chu === 'Máy lập phiếu thông ca 12.500đ' && x.dich.tc === 12500 && x.dich.cong === 0, `N3k. phiếu thông ca → "Máy lập phiếu thông ca 12.500đ", đích tc (${J(x)})`); }

// ---- N4. kiểu B: web không ghi gì người đó cả ngày mà HRM có lịch, thiếu chấm công, phạt 200.000đ
const rB = () => R({ e: 902, code: '902', name: 'Nhân viên Hai', ca: '', kieu: 'khoan', r: undefined, web: null, hrm: HT({ tu: 200000, phat: 200000 }),
  lech: ['HRM tự phạt 200.000đ (Thiếu chấm công) mà web không phạt — xoá ca / xoá phạt trên HRM, hoặc ghi phạt trên web'], tt: 'lech' });
const boB = { k: 'gq:902:20261207:LHP', nguon: 'gq', e: 902, ma: '902', ten: 'Nhân viên Hai', d: D, ca: '', cs: 'LHP', vi: 'Web không ghi người này ngày 07/12 mà HRM có lịch ở LHP, tự phạt 200.000đ — anh chưa chốt cách làm, anh xem', tien: 200000 };
{ const r = rB(), x = xuLy(r, C0({ bo: [boB] }));
  eq(chu(x), ['Giữ phạt HRM', 'Máy gỡ lịch'], 'N4a. kiểu B → hai nút');
  eq(x.nut.map((b) => b.k), [khoaGiuPhat(r), khoaGoLich(r)], 'N4a. khoá hai nút');
  const g = xuLy(r, C0({ bo: [boB], duyet: new Set([khoaGiuPhat(r)]) }));
  ok(g.chon?.chu === '✓ Giữ phạt HRM' && g.cach === 'giu_phat' && g.dich.phat === 200000, `N4b. Giữ phạt HRM → đích giữ phạt (${J(g)})`);
  const m = xuLy(r, C0({ bo: [boB], duyet: new Set([khoaGoLich(r)]) }));
  ok(m.chon?.chu === '✓ Máy gỡ lịch' && m.cach === 'go_lich' && m.dich.phat === 0, `N4c. Máy gỡ lịch → đích không phạt (${J(m)})`); }
// N4d–N4j (phần việc 7): "Máy gỡ lịch" thành việc gq gửi máy lúc Chốt ngày (dấu b = anh chọn), ghi vào viec của dòng; mục kiểu B không có tiền tròn ca → không mời
{ const r = rB();
  for (const t of [300000, undefined]) eq(chu(xuLy(r, C0({ bo: [{ ...boB, tien: t }] }))), ['Giữ phạt HRM', 'Anh tự sửa trên HRM'], `N4d. mục kiểu B tiền ${t} (không tròn ca / thiếu) → không mời Máy gỡ lịch`);
  const m = xuLy(r, C0({ bo: [boB], duyet: new Set([khoaGoLich(r)]) }));
  eq(m.goi, [viecKieuB(boB)], 'N4e. chọn Máy gỡ lịch → một việc gq cho máy');
  ok(m.goi?.[0]?.b === true && m.goi[0].loai === 'lich' && m.goi[0].ca === '' && m.goi[0].tien === 200000 && m.goi[0].d === D && m.goi[0].k === boB.k, `N4e. việc gq: dấu b, loại lịch, không ca, tiền quỹ phạt (${J(m.goi)})`);
  ok(!xuLy(r, C0({ bo: [boB] })).goi?.length && !xuLy(r, C0({ bo: [boB], duyet: new Set([khoaGiuPhat(r)]) })).goi?.length && Array.isArray(xuLy(R(), C0()).goi), 'N4f. chưa chọn / Giữ phạt HRM → không có việc (goi luôn là mảng)');
  const cx = C0({ V: { viec: [], bo: [boB], khop: [] }, duyet: new Set([khoaGoLich(r)]) }), s = soChot([r], cx)[0];
  ok(J(s.viec) === J([boB.k]) && s.cach === 'go_lich', `N4g. số lúc chốt ghi việc gq vào viec của dòng (${J(s)})`);
  ok(nhomNgay([r], cx).reduce((a, b) => a + b.dau.may, 0) === 1, 'N4g. đếm là một việc máy sẽ làm sau khi chốt');
  const g = goiChot({ d: D, rows: [r], ctx: cx });
  ok(g.p_moi.length === 1 && g.p_moi[0].k === boB.k && g.p_moi[0].b === true && g.p_moi[0].dong === s.dong && g.p_moi[0].tien === 200000, `N4h. Chốt ngày gửi việc gq kèm khoá dòng (${J(g.p_moi)})`);
  const so1 = { id: 5, k: boB.k, loai: 'lich', nguon: 'gq', ngay: D, ca: '', cs: 'LHP', tien: 200000, trang: 'cho' };
  const g2 = goiChot({ d: D, rows: [r], ctx: cx, doc: { may: [so1] } });
  ok(!g2.p_moi.length && !g2.p_xoa.length, `N4h. sổ đã có việc gq cùng số → không gửi lại, không huỷ (${J(g2)})`);
  const g3 = goiChot({ d: D, rows: [r], ctx: C0({ V: { viec: [], bo: [boB], khop: [] }, duyet: new Set([khoaGiuPhat(r)]) }), doc: { may: [so1] } });
  ok(!g3.p_moi.length && J(g3.p_xoa) === J([5]), `N4i. đổi sang Giữ phạt HRM rồi chốt lại → huỷ việc gq còn chờ (${J(g3)})`); }
{ const cx = C0({ V: { viec: [job()], bo: [], khop: [] } }), g = goiChot({ d: D, rows: [rX2()], ctx: cx });
  ok(g.p_moi.length === 1 && g.p_moi[0].k === 'x2:71' && g.p_moi[0].dong === soChot([rX2()], cx)[0].dong && J(g.p_bo) === '[]', `N4j. việc máy đang tích mang khoá dòng (${J(g.p_moi)})`); }
// N4k (rà soát cuối 22/12, I3): việc Chủ đã Hoàn lại (sổ cho_xoa / da_hoan / loi_xoa, cùng số) → ô tích tắt + ghi "đã Hoàn lại", không vào đích / đếm máy / gói chốt
//      (trước đây ô vẫn bật, Chốt ngày lặng lẽ bỏ việc → số lúc chốt chờ HRM có việc mà máy không làm)
{ const hoan = { id: 9, k: 'x2:71', loai: 'cong', nguon: 'x2', ngay: D, ca: 'Sáng', cs: 'LHP', e: 901, ma: '901', tien: 99000, gc: 'ghi chú thử', trang: 'da_hoan' };
  const cx = C0({ V: { viec: [job()], bo: [], khop: [], hoan: [hoan] } }), x = nhomNgay([rX2()], cx)[0].cs[0].xl[0];
  ok(x.tich.length === 1 && x.tich[0].bat === false && x.tich[0].hoan === true && /đã Hoàn lại/.test(x.tich[0].chu), `N4k. việc đã Hoàn lại → ô tắt, ghi rõ (${J(x.tich)})`);
  const g = goiChot({ d: D, rows: [rX2()], ctx: cx, doc: { may: [hoan] } });
  ok(!g.p_moi.length && !g.p_bo.length && J(soChot([rX2()], cx)[0].viec) === '[]', `N4k. không gửi việc, không ghi "bỏ tích", số lúc chốt không có việc (${J(g)})`);
  const y = nhomNgay([rX2()], C0({ V: { viec: [job({ tien: 120000 })], bo: [], khop: [], hoan: [hoan] } }))[0].cs[0].xl[0];
  ok(y.tich[0].bat === true && !y.tich[0].hoan, `N4k. số đã đổi (khác việc đã Hoàn lại) → ô bật như thường (${J(y.tich)})`); }

// ---- N5. phiếu có trên HRM mà web không lập
{ const r = R({ hrm: H0({ tru: 50000, phieu: ['Phiếu trừ 50.000đ "Phiếu thử"'], phieuDs: [{ tru: true, tien: 50000, ten: 'Phiếu thử', ghi: '', khop: '' }] }) }), x = xuLy(r, C0());
  eq(chu(x), ['Phiếu đúng — giữ', 'HRM sai — anh tự xoá trên HRM'], 'N5a. phiếu HRM web không lập → hai nút');
  eq(x.nut.map((b) => b.k), [khoaPhieuGiu(r, 0), khoaTuSua(r, 'phieu')], 'N5a. khoá hai nút');
  const g = xuLy(r, C0({ duyet: new Set([khoaPhieuGiu(r, 0)]) })), s = xuLy(r, C0({ duyet: new Set([khoaTuSua(r, 'phieu')]) }));
  ok(g.cach === 'phieu_giu' && g.dich.tru === 50000 && s.cach === 'tu_sua' && s.dich.tru === 0, `N5b. Phiếu đúng giữ số HRM · anh tự xoá → đích bỏ phiếu (${J(g.dich)} ${J(s.dich)})`);
  const k = R({ hrm: H0({ tru: 50000, phieuDs: [{ tru: true, tien: 50000, ten: 'Phiếu thử', ghi: '', khop: 'khớp trừ lương của web' }] }) });
  ok(xuLy(k, C0()).nhom === 'khop', 'N5c. phiếu HRM đã khớp khoản web → không hỏi'); }

// ---- các chỗ B khác (bảng mục 6B)
{ const r = R({ kieu: 'hrm', r: undefined, web: null, hrm: H0({ vao: '06:40', ra: '12:35' }), lech: ['HRM có công, web không ghi đi làm — kiểm tra'], bu: true, buK: 'lc:901:20261207:115', tt: 'lech' }), x = xuLy(r, C0());
  eq(chu(x), ['Bù vào web', 'Thử việc, không lương', 'HRM sai — anh tự sửa trên HRM'], 'N12a. không có ca trên web → ba nút');
  ok(x.nut[0].link === 'bu' && x.nut[0].k === 'lc:901:20261207:115' && x.nut[1].k === khoaThu(901, D, 900 + 113) && x.nut[2].k === khoaTuSua(r, 'khongca'), `N12a. khoá: Bù = khoá lc, thử việc = blt (${J(x.nut)})`);
  const y = xuLy({ ...r, buK: undefined, hrm: H0({ vao: '06:40', ra: '' }) }, C0());
  ok(!chu(y).includes('Bù vào web') && chu(y).includes('Thử việc, không lương'), 'N12b. HRM thiếu giờ → không có nút Bù vào web');
  const t = xuLy(r, C0({ duyet: new Set([khoaThu(901, D, 900 + 113)]) }));
  ok(t.chon?.chu === '✓ Thử việc, không lương' && t.cach === 'thu' && t.dich.gio === 5.75, `N12c. Thử việc → giờ HRM (${J(t)})`);
  const h = xuLy(r, C0({ duyet: new Set([khoaThu(901, '2026-12-01', 911), khoaThu(901, '2026-12-02', 911)]) }));
  ok(!chu(h).includes('Thử việc, không lương'), 'N12d. đã tích đủ 2 ca thử việc trong tháng → hết nút Thử việc');
  const b = xuLy(R({ daBu: 'lc:901:20261207:115' }), C0());
  ok(b.chon?.chu === '✓ Bù vào web' && b.cach === 'bu' && b.con === 0, `N12e. dòng web đã bù → ✓ Bù vào web (${J(b)})`); }
{ const r = R({ e: null, code: 'X77', name: 'Hrm X77', kieu: 'hrm', r: undefined, web: null, lech: ['Mã này chỉ có trên HRM, web không có người này'], tt: 'lech' }), x = xuLy(r, C0());
  eq(chu(x), ['Ghép mã', 'HRM sai — anh tự sửa trên HRM'], 'N12f. mã chỉ có trên HRM → Ghép mã · HRM sai');
  ok(x.nut[0].link === 'ghep' && x.nut[1].k === khoaTuSua(r, 'ma') && KHOA_MAY_CHU.test(x.nut[1].k), 'N12f. Ghép mã là đường sang chỗ ghép, khoá bla đúng dạng'); }
{ const chuT = 'HRM chưa có ca này — thêm ca / bổ sung chấm công trên HRM', kt = khoaThu(901, D, 501), kv = khoaNghiViec(901, D, 501);
  const r = R({ hrm: null, lech: [chuT], thu: { k: kt, chu: chuT, duyet: false, da: 0, het: false }, nv: { k: kv, chu: chuT, duyet: false }, tt: 'lech' }), x = xuLy(r, C0());
  eq(chu(x), ['Thử việc, không lương', 'Nghỉ việc, không lương', 'Anh tự thêm trên HRM'], 'N12g. web có ca mà HRM không có → ba nút');
  ok(x.nut[0].k === kt && x.nut[1].k === kv && x.nut[2].k === khoaTuSua(r, 'them'), 'N12g. khoá blt · blv · bla them');
  const het = xuLy({ ...r, thu: { ...r.thu, het: true, da: 2 } }, C0());
  ok(!chu(het).includes('Thử việc, không lương') && chu(het).includes('Nghỉ việc, không lương'), 'N12h. hết lượt thử việc → chỉ còn Nghỉ việc / Anh tự thêm');
  const d = xuLy({ ...r, lech: [], thu: { ...r.thu, duyet: true }, nhan: ['tv'], web: W0({ luong: 0, luongGoc: 115000 }) }, C0({ duyet: new Set([kt]) }));
  ok(d.chon?.chu === '✓ Thử việc, không lương' && d.cach === 'thu', `N12i. đã tích Thử việc → ✓ (${J(d)})`); }
{ const r = R({ hrm: H0({ vao: '', ra: '', gio: 0, luong: 0 }), lech: ['Thiếu chấm công — bổ sung chấm công trên HRM'], tt: 'lech' }), x = xuLy(r, C0());
  ok(J(chu(x)) === J(['Anh tự sửa trên HRM']) && x.nut[0].k === khoaTuSua(r, 'thieu') && x.ly === 'Thiếu chấm công', `N12j. Thiếu chấm công → Anh tự sửa trên HRM (${J(x)})`); }
{ const r = R({ nhan: ['tm'], web: W0({ luong: 100000, muc: null }), lech: ['Ca trả ngoài mà HRM cũng có công (LHP · Ca Sáng) — dễ trả hai lần'], tt: 'lech' }), x = xuLy(r, C0());
  eq(chu(x), ['HRM sai — anh tự xoá công trên HRM', 'Không phải trả ngoài'], 'N12k. trả ngoài mà HRM có công → hai nút');
  ok(x.nut[0].k === khoaTuSua(r, 'tm') && x.nut[1].k === khoaKhongTm(r), 'N12k. khoá bla tm · blk');
  const s = xuLy(r, C0({ duyet: new Set([khoaTuSua(r, 'tm')]) })), k = xuLy(r, C0({ duyet: new Set([khoaKhongTm(r)]) }));
  ok(s.dich.gio === 0 && k.cach === 'khong_tm' && k.dich.gio === 5.75, `N12l. xoá công → đích 0 giờ · không phải trả ngoài → giờ HRM (${J(s.dich)} ${J(k.dich)})`); }
{ const r = R({ nhan: ['tm'], hrm: null, hrmVi: 'tm', web: W0({ luong: null, muc: null }), lech: ['Ca trả ngoài chưa ghi tiền đã trả'], tt: 'lech' }), x = xuLy(r, C0());
  ok(J(chu(x)) === J(['Ghép phiếu chi / ghi tiền']) && x.nut[0].link === 'tm' && x.con === 1, `N12m. trả ngoài chưa ghi tiền → chỉ có đường sang Trả tiền mặt, vẫn chưa chọn (${J(x)})`); }
{ const r = R({ hrm: H0({ cs: 'ĐK' }), lech: ['HRM chấm công ở ĐK, web ghi LHP — xem lại web hay HRM ghi sai quán'], tt: 'lech' }), x = xuLy(r, C0());
  eq(chu(x), ['Theo HRM (Duyệt)', 'Anh tự sửa trên HRM'], 'N12n. khác cơ sở → Theo HRM (Duyệt) · Anh tự sửa trên HRM');
  ok(x.nut[0].k === khoaChotHrm(r), 'N12n. Theo HRM = khoá blh (như nút Chốt theo HRM cũ)'); }
{ const r = R({ lechC: ['HRM chấm công ở ĐK, web ghi LHP — xem lại web hay HRM ghi sai quán'], chot: { k: 'blc:1', kh: 'blh:1', theo: 'web', duyet: true, kd: 'blc:1' }, tt: 'chot' }), x = xuLy(r, C0());
  ok(x.chon?.chu === '✓ Anh tự sửa trên HRM' && x.cach === 'tu_sua' && x.con === 0, `N12o. khoá Chốt cũ (blc) đọc như "Anh tự sửa trên HRM" (${J(x)})`); }
{ const r = R({ kieu: 'nghi', ly: 'tu_tim', web: WN(), hrm: H0(), nhan: ['nghi'], lech: ['Web ghi nghỉ mà HRM vẫn có công ca này — kiểm tra'], tt: 'lech' }), x = xuLy(r, C0());
  ok(x.nhom === 'b' && x.nut.some((b) => b.k === khoaTuSua(r, 'khongca')), `N12p. nghỉ mà HRM có công → phải chọn (${J(x)})`); }
{ const r = R({ lech: ['Một chữ lệch lạ chưa biết'], tt: 'lech' }), x = xuLy(r, C0());
  ok(x.nhom === 'b' && x.con === 1, 'N12q. chữ lệch lạ → vẫn bắt chọn (không bỏ sót)'); }
{ const r = R({ kieu: 'nghi', ly: 'tu_tim', web: WN(), hrm: null, nhan: ['nghi'], lech: ['Dòng nghỉ này chưa duyệt (Duyệt theo buổi) — chưa tính trừ / phạt'], tt: 'lech' }), x = xuLy(r, C0());
  ok(x.nhom === 'khop' && x.con === 0, 'N12r. "chưa duyệt" chỉ để biết (ngày đã chờ duyệt rồi)'); }

// ---- N6. nhomNgay: đủ 3 ca × 4 cơ sở, cơ sở trống có mục, cơ sở khớp hết thì gập
{ const rows = [R(), R({ e: 903, code: '903', cs: 'ĐK', r: 503 }), lechG(6, 4, false, { e: 904, code: '904', cs: 'LL', r: 504 }), R({ e: 905, code: '905', ca: 'Chiều', r: 505 }),
    R({ e: 906, code: '906', cs: 'LLB', r: 506 }), R({ e: 907, code: '907', ca: '', kieu: 'khoan', r: undefined, web: WN({ cong: 30000 }), hrm: null })];
  const N = nhomNgay(rows, C0());
  eq(N.slice(0, 3).map((b) => b.ca), ['Sáng', 'Chiều', 'Tối'], 'N6a. ba khối ca theo thứ tự');
  ok(N.slice(0, 3).every((b) => J(b.cs.map((c) => c.cs)) === J(['LHP', 'ĐK', 'HS', 'LL'])), 'N6b. mỗi khối ca đủ 4 cơ sở LHP · ĐK · HS · LL');
  const sang = N[0], hs = sang.cs.find((c) => c.cs === 'HS'), lhp = sang.cs.find((c) => c.cs === 'LHP'), ll = sang.cs.find((c) => c.cs === 'LL');
  ok(hs.trong === true && !hs.rows.length && lhp.gap === true && lhp.trong === false && ll.gap === false, `N6c. HS trống · LHP khớp hết thì gập · LL có chỗ lệch thì không gập (${J(sang.cs.map((c) => [c.cs, c.trong, c.gap]))})`);
  ok(sang.dau.nguoi === 3 && sang.dau.chon === 1 && sang.dau.may === 0, `N6d. dòng đầu ca: 3 người, 1 chỗ cần chọn (${J(sang.dau)})`);
  ok(N.length === 5 && N[3].ca === 'LLB' && N[3].cs[0].rows.length === 1 && N[4].ca === 'khoan' && N[4].cs.flatMap((c) => c.rows).length === 1, `N6e. Lela Box và khoản không theo ca là hai khối cuối (${J(N.map((b) => b.ca))})`);
  const can = new Map([[`${D}|Sáng|HS`, 1]]), dem = { coL: true, hrmCo: { [`${D}|Sáng|LHP`]: 1 }, tmCo: {}, tvCo: {}, nvCo: {}, chCo: {} };
  const N2 = nhomNgay(rows, C0({ can, dem })), hs2 = N2[0].cs.find((c) => c.cs === 'HS');
  ok(hs2.db?.st === 'thieu' && hs2.db.diff === -1 && hs2.db.xl?.nut?.[0]?.chu === 'Đồng ý thiếu' && hs2.db.xl.nut[0].k === khoaThua(D, 'Sáng', 'HS', -1) && N2[0].dau.chon === 2,
    `N6f. thiếu định biên: dòng đầu cơ sở có nút "Đồng ý thiếu" (khoá bld) và tính vào số cần chọn (${J(hs2.db)})`);
  const N3 = nhomNgay(rows, C0({ can, dem, duyet: new Set([khoaThua(D, 'Sáng', 'HS', -1)]) }));
  ok(N3[0].cs.find((c) => c.cs === 'HS').db.ok === true && N3[0].dau.chon === 1, 'N6g. đã Đồng ý thiếu → hết chỗ cần chọn');
  const lhp2 = N2[0].cs.find((c) => c.cs === 'LHP'); ok(lhp2.db?.st === 'khong' && lhp2.gap === true, 'N6h. cơ sở không có định biên: chỉ đếm người, vẫn gập'); }

// ---- N7. trangNgay
{ const tt0 = { chua_duyet: 0, chot: null, trang: null, do_n: 0, may: { tong: 0, cho: 0, xong: 0, loi: 0 } };
  const T = (o) => trangNgay({ d: D, homNay: HOM, tt: tt0, fileMoi: true, rows: [], ctx: C0(), ...o });
  const a = T({ d: '2026-12-20' }); ok(a.trang === 'cho_duyet' && a.vi === 'Ngày chưa qua', `N7a. ngày mai → Chờ duyệt, "Ngày chưa qua" (${J(a)})`);
  ok(T({ d: HOM }).vi === 'Ngày chưa qua', 'N7b. hôm nay cũng chưa qua');
  const b = T({ tt: { ...tt0, chua_duyet: 2 } }); ok(b.trang === 'cho_duyet' && /^còn 2 buổi/.test(b.vi), `N7c. còn 2 buổi chưa duyệt (${J(b)})`);
  const c = T({ fileMoi: false }); ok(c.trang === 'cho_duyet' && c.vi === 'Chờ file HRM được Tính lại lương sau ngày 07/12', `N7d. file chưa đủ mới (${J(c)})`);
  const r = lechG(6, 4), e = T({ rows: [r] }); ok(e.trang === 'can_xu_ly' && e.n.chon === 1, `N7e. một dòng B chưa chọn → Cần xử lý · 1 (${J(e)})`);
  const f = T({ rows: [r], ctx: C0({ duyet: new Set([khoaTuSua(r, 'gio')]) }) }); ok(f.trang === 'san_sang' && f.n.chon === 0, `N7f. chọn hết → Sẵn sàng chốt (${J(f)})`);
  const g = T({ rows: [rX2()], ctx: C0({ V: { viec: [job()], bo: [], khop: [] } }) }); ok(g.trang === 'san_sang' && g.n.may === 1, `N7g. chỉ có việc máy → Sẵn sàng chốt, đếm 1 việc máy (${J(g)})`);
  const chot = { luc: '2026-12-08 09:00:00', boi: 'Chủ', nguon: 'nut' };
  const h = T({ tt: { ...tt0, chot, trang: 'doi', do_n: 2 } }); ok(h.trang === 'doi' && h.n.do === 2, `N7h. đã chốt + HRM đổi 2 dòng → đỏ (${J(h)})`);
  { const q0 = T({}), q2 = T({ tt: { ...tt0, chua_duyet: 2 } }), qk = T({ tt: { ...tt0, chot, trang: 'khop', chua_duyet: 1 } }), qf = T({ fileMoi: false, tt: { ...tt0, chua_duyet: 3 } });
    ok(q0.n.qlt === 0 && q2.n.qlt === 2 && qk.n.qlt === 1 && qf.n.qlt === 3, `N7q. số buổi Quản lý tổng chưa duyệt có ở mọi trạng thái ngày (kể cả ngày đã chốt) — để dải ngày ghi QLT ✓ / QLT còn N (${[q0, q2, qk, qf].map((x) => x.n.qlt).join(',')})`); }
  const i = T({ tt: { ...tt0, chot, trang: 'khop' } }); ok(i.trang === 'khop', 'N7i. đã chốt, khớp → ✅');
  // N7j (rà soát 31/12 lần 5): việc máy lỗi đếm riêng — máy không tự làm lại; n.dang chỉ còn việc chờ (trước: 2 = chờ + lỗi)
  const j = T({ tt: { ...tt0, chot, trang: 'dang_sua', may: { tong: 3, cho: 1, xong: 1, loi: 1 } } });
  ok(j.trang === 'da_chot' && j.n.dang === 1 && j.n.loi === 1 && j.vi === 'Đã chốt · máy đang sửa 1 · máy lỗi 1', `N7j. đã chốt, máy còn 1 việc chờ + 1 việc lỗi (${J(j)})`);
  // N7t. máy chủ ghi "khớp" khi không còn việc chờ, kể cả còn việc LỖI → web không ghi Khớp (trước: ✅ Khớp, việc lỗi khuất)
  const jr = T({ tt: { ...tt0, chot, trang: 'khop', may: { tong: 2, cho: 0, xong: 1, loi: 1 } } });
  ok(jr.trang === 'da_chot' && jr.n.loi === 1 && jr.n.dang === 0 && jr.vi === 'Đã chốt · máy lỗi 1', `N7t. "khớp" mà còn việc lỗi → Đã chốt · máy lỗi 1 (${J(jr)})`);
  const js = T({ tt: { ...tt0, chot, trang: 'doi', do_n: 1, may: { tong: 1, loi: 1 } } }); ok(js.trang === 'doi', `N7u. HRM đổi sau chốt vẫn đứng trước việc lỗi (${J(js)})`);
  const k = T({ tt: { ...tt0, chot, trang: null } }); ok(k.trang === 'da_chot', 'N7k. vừa chốt, chưa có kết quả → 🔒');
  // N7n. ca Nghỉ hẳn Chủ chưa chọn tiền (anh Tiến 30/12/2026): ngày Cần xử lý (đếm chung số chỗ cần), chọn rồi thì Sẵn sàng chốt; còn buổi chưa duyệt thì vẫn Chờ duyệt
  { const nh = (c, id = 1) => ({ id, date: D, nh_chon: c });
    const a1 = T({ ctx: C0({ nh: [nh(null)] }) }); ok(a1.trang === 'can_xu_ly' && a1.n.nh === 1 && a1.n.chon === 0 && a1.vi === 'Cần xử lý · 1', `N7n. một ca nghỉ hẳn chưa chọn tiền → Cần xử lý · 1 (${J(a1)})`);
    const a2 = T({ ctx: C0({ nh: [nh('khong'), nh('phat', 2), nh('tru', 3)] }) }); ok(a2.trang === 'san_sang' && a2.n.nh === 0, `N7o. mọi ca nghỉ hẳn đã chọn → Sẵn sàng chốt (${J(a2)})`);
    const a3 = T({ rows: [r], ctx: C0({ nh: [nh(null), nh(null, 2)] }) }); ok(a3.trang === 'can_xu_ly' && a3.n.nh === 2 && a3.n.chon === 1 && a3.vi === 'Cần xử lý · 3', `N7p. 1 dòng B + 2 ca nghỉ hẳn → Cần xử lý · 3 (${J(a3)})`);
    const a4 = T({ tt: { ...tt0, chua_duyet: 1 }, ctx: C0({ nh: [nh(null)] }) }); ok(a4.trang === 'cho_duyet' && a4.n.nh === 1, `N7r. còn buổi chưa duyệt → vẫn Chờ duyệt, vẫn đếm ca nghỉ hẳn (${J(a4)})`);
    const a5 = T({}); ok(a5.n.nh === 0 && a5.trang === 'san_sang', `N7s. không có ca nghỉ hẳn → n.nh = 0 (${J(a5)})`); }
}

// ---- N8. ghiChu: chữ đỏ khi bị phạt bỏ ca / bị trừ x2
{ const bo = ghiChu(R({ kieu: 'nghi', ly: 'bo_ca', nghiPhat: 200000, nhan: ['nghi'], web: WN({ phat: 200000 }), hrm: null, items: [{ k: 'phat:31', loai: 'phat', cot: 'phat', tien: 200000, trang: 'co' }],
    ghi: ['Nghỉ: Bỏ ca · không có người thay', 'Phạt bỏ ca 200.000đ'] }));
  ok(bo.do === true && bo.chu === 'Nghỉ: Bỏ ca · không có người thay · Phạt bỏ ca 200.000đ', `N8a. bỏ ca → chữ đỏ, giữ nguyên chữ (${J(bo)})`);
  const x2 = ghiChu(R({ kieu: 'nghi', ly: 'nho_ql', nhan: ['nghi'], web: WN({ tru: 99000 }), hrm: null, items: [{ k: 'tru:32', loai: 'tru', cot: 'tru', tien: 99000, trang: 'co' }],
    ghi: ['Nghỉ: Nhờ quản lý tìm · Nhân viên Ba làm thay (x2)', 'Trừ bằng tiền phiếu x2 của Nhân viên Ba = 99.000đ'] }));
  ok(x2.do === true && /trừ x2 lương 99\.000đ/.test(x2.chu) && /^Nghỉ: Nhờ quản lý tìm · Nhân viên Ba làm thay \(x2\)/.test(x2.chu), `N8b. nhờ quản lý tìm có trừ x2 → đỏ, "trừ x2 lương 99.000đ" (${J(x2)})`);
  const tu = ghiChu(R({ kieu: 'nghi', ly: 'tu_tim', nhan: ['nghi'], web: WN(), hrm: null, ghi: ['Nghỉ: Tự tìm người thay · Nhân viên Ba làm thay'] }));
  ok(tu.do === false && tu.chu === 'Nghỉ: Tự tìm người thay · Nhân viên Ba làm thay', `N8c. tự tìm người thay → chữ xám (${J(tu)})`);
  const dc = ghiChu(R({ kieu: 'nghi', ly: 'doi_ca', nhan: ['nghi'], web: WN(), hrm: null, ghi: ['Nghỉ: doi_ca · không có người thay'] }));
  ok(dc.do === false && /^Nghỉ: Đổi ca · không có người thay$/.test(dc.chu), `N8d. đổi ca → "Nghỉ: Đổi ca", chữ xám (${J(dc)})`);
  const ho = ghiChu(R({ nhan: ['ho', 'x2'], ghi: ['Làm hộ Nhân viên Hai (Nhờ quản lý tìm)', 'Cộng x2 · 5,75 giờ = 115.000đ'] }));
  ok(ho.do === false && ho.chu === 'Làm hộ Nhân viên Hai (Nhờ quản lý tìm) · Cộng x2 · 5,75 giờ = 115.000đ', 'N8e. làm hộ / x2 được cộng → chữ xám, giữ nguyên'); }

// ---- N9. tienTc: tiền ăn thông ca
{ const a = R({ r: 511 }), b = R({ ca: 'Tối', r: 512, web: W0({ in: '17:30', out: '23:00', gio: 5.5, luong: 110000 }), hrm: H0({ ten: 'Ca tối', vao: '17:30', ra: '23:00', gio: 5.5, luong: 110000, pc: 25000 }) });
  const rows = [a, b], tb = tienTc(b, rows), ta = tienTc(a, rows);
  ok(tb.tien === 25000 && tb.nguon === 'hrm' && !tb.hrmKhac, `N9a. 2 ca đủ giờ cùng cơ sở → 25.000 · HRM tự cộng ở dòng ca cuối (${J(tb)})`);
  ok(ta.tien === 0 && ta.nguon === '', `N9b. dòng ca đầu không ghi (${J(ta)})`);
  const bk = { ...b, hrm: { ...b.hrm, pc: 20000 } }, tk = tienTc(bk, [a, bk]); ok(tk.tien === 25000 && tk.hrmKhac === 20000, `N9c. HRM ghi số khác → kèm số HRM (${J(tk)})`);
  const it = (r) => [{ k: `tc:901:20261207:${r}`, loai: 'tc', cot: 'cong', tien: 12500, trang: 'co' }];
  const c = R({ cs: 'ĐK', r: 521, items: it(521), web: W0({ cong: 12500 }) }), d = R({ ca: 'Tối', r: 522, items: it(522), web: W0({ cong: 12500, gio: 5.5, luong: 110000 }), hrm: H0({ ten: 'Ca tối', gio: 5.5, luong: 110000 }) });
  const tc = tienTc(c, [c, d]), td = tienTc(d, [c, d]);
  ok(tc.tien === 12500 && tc.nguon === 'phieu' && td.tien === 12500 && td.nguon === 'phieu', `N9d. 2 cơ sở → mỗi dòng 12.500 · phiếu cộng (${J([tc, td])})`);
  const lle = R({ cs: 'LLB', r: 531 }), lle2 = R({ cs: 'LLB', ca: 'Tối', r: 532, web: W0({ gio: 5.5 }) });
  ok(tienTc(lle2, [lle, lle2]).tien === 0, 'N9e. Lela Box không tính tiền ăn thông ca');
  const ngan = R({ ca: 'Chiều', r: 541, web: W0({ gio: 1.5, luong: 30000 }) }); ok(tienTc(ngan, [a, ngan]).tien === 0, 'N9f. 2 ca cùng cơ sở mà chưa đủ 8 giờ → không có'); }

// ---- N10. soChot: số lúc chốt, mỗi dòng một khoá
{ const h1 = R({ e: 908, code: '908', kieu: 'hrm', r: undefined, web: null, bu: true, lech: ['HRM có công, web không ghi đi làm — kiểm tra'], tt: 'lech' });
  const h2 = { ...h1, hrm: H0({ vao: '07:00', ra: '09:00', gio: 2, luong: 40000 }) };
  const rows = [R(), lechG(6, 4, false, { e: 909, code: '909', r: 509 }), h1, h2], S = soChot(rows, C0());
  ok(S.length === 4 && new Set(S.map((s) => s.dong)).size === 4, `N10a. mọi dong khác nhau (${J(S.map((s) => s.dong))})`);
  ok(S.some((s) => s.dong === '908||LHP|Sáng|hrm') && S.some((s) => s.dong === '908||LHP|Sáng|hrm#2'), 'N10b. hai dòng trùng khoá → thêm #2');
  const b = S.find((s) => s.dong === dongKhoa(rows[1])); ok(b && b.cho === true && b.cach === '', `N10c. dòng B chưa chọn → cho = true (${J(b)})`);
  const a = S.find((s) => s.dong === dongKhoa(rows[0]));
  ok(a.cho === false && a.cach === 'khop' && a.emp === 901 && a.ma === '901' && a.cs === 'LHP' && a.ca === 'Sáng' && a.kieu === 'lam'
    && J(Object.keys(a.web)) === J(['gio', 'luong', 'cong', 'tru', 'phat', 'tc']) && J(Object.keys(a.hrm)) === J(['gio', 'luong', 'cong', 'tru', 'phat', 'tc', 'vao', 'ra', 'tu'])
    && J(Object.keys(a.dich)) === J(['gio', 'cong', 'tru', 'phat', 'tc']) && Array.isArray(a.viec), `N10d. đủ trường số lúc chốt (${J(a)})`);
  const v = soChot([rX2()], C0({ V: { viec: [job()], bo: [], khop: [] } }))[0]; ok(J(v.viec) === J(['x2:71']) && v.cach === 'may', `N10e. việc máy đang tích ghi vào viec (${J(v)})`);
  const v2 = soChot([rX2()], C0({ V: { viec: [job()], bo: [], khop: [] }, boTich: new Set([khoaBoTich(D, 'x2:71')]) }))[0]; ok(!v2.viec.length, 'N10f. việc bỏ tích không ghi vào viec');
  eq(dongKhoa(R({ e: null, code: '0x77', kieu: 'hrm' })), '0|X77|LHP|Sáng|hrm', 'N10g. dòng không có người trên web: khoá theo mã gọn');
  eq(dongKhoa(R({ ca: '', kieu: 'khoan' })), '901||LHP|-|khoan', 'N10h. khoản không theo ca: ca = "-"'); }

// ---- N11. tienDong: không tính tiền ăn thông ca ở cả hai bên
{ const r = R({ items: [{ k: 'tc:901:20261207:501', loai: 'tc', cot: 'cong', tien: 12500, trang: 'co' }], web: W0({ cong: 12500 }),
    hrm: H0({ pc: 25000, cong: 12500, phieuDs: [{ tru: false, tien: 12500, ten: 'Phụ cấp thông ca', ghi: '', khop: 'khớp phụ cấp thông ca của web' }] }) }), t = tienDong(r);
  ok(t.web === 115000, `N11a. web có phiếu thông ca 12.500 → không gồm 12.500 (${J(t)})`);
  ok(t.hrm === 115000 && t.chenh === 0, `N11b. HRM có phụ cấp ca 25.000 + phiếu thông ca → không gồm (${J(t)})`);
  const x = tienDong(R({ web: W0({ cong: 99000, tru: 0, phat: 0 }), hrm: H0({ luong: 110000, cong: 99000, phat: 20000 }) }));
  ok(x.web === 214000 && x.hrm === 189000 && x.chenh === -25000, `N11c. lương + cộng − trừ − phạt (${J(x)})`);
  const f = tienDong(R({ nhan: ['ft'], web: W0({ luong: null, muc: null }) })); ok(f.web === null && f.chenh === null, 'N11d. lương tháng: web không nhân được → không có chênh');
  const m = tienDong(R({ nhan: ['tm'], hrm: null, hrmVi: 'tm', web: W0({ luong: 100000, muc: null }), tienMat: { vao: '06:45', ra: '12:30', gio: 5.75, luong: 100000 } }));
  ok(m.web === 100000 && m.hrm === 100000 && m.chenh === 0, `N11e. trả ngoài: phía HRM là tiền mặt đã trả (${J(m)})`); }

// ---- N13. congNgay: cộng cả ngày (không tính Lela Box), tổng từng cơ sở
{ const rows = [R(), lechG(6, 4.5, false, { e: 903, code: '903', cs: 'ĐK', r: 503 }), R({ e: 906, code: '906', cs: 'LLB', r: 506 })], c = congNgay(rows, C0());
  ok(c.web === 115000 + 120000 && c.hrm === 115000 + 90000 && c.theoHrm === 1 && c.choXuLy === 0, `N13a. cộng cả ngày bỏ Lela Box (${J(c)})`);
  ok(J(c.cs.map((x) => x.cs)) === J(['LHP', 'ĐK', 'HS', 'LL']) && c.cs[1].web === 120000 && c.cs[1].hrm === 90000 && c.cs[1].chenh === -30000, `N13b. tổng từng cơ sở (${J(c.cs)})`);
  // bản vẽ 18/12: "gồm … đã tự theo HRM và … đang chờ ở cột Xử lý" · số người · Lela Box chỉ xem (HRM) — dòng Cộng cả ngày (22/12 làm giống bản vẽ)
  ok(c.theoHrmTien === -30000 && c.choTien === 0 && c.nguoi === 2 && c.llb === 115000 && c.llbNguoi === 1, `N13c. tiền tự theo HRM / đang chờ, số người, Lela Box (${J(c)})`);
  const b = congNgay([R(), lechG(9, 6.5, false, { e: 904, code: '904', cs: 'HS', r: 504 })], C0());
  ok(b.choXuLy === 1 && b.choTien === b.cs[2].chenh && b.choTien !== 0 && b.theoHrmTien === 0, `N13d. dòng cam: tiền vào "đang chờ" (${J(b)})`); }

// ---- N14. viecNgay + dạng khoá
{ const V = { viec: [job(), job({ k: 'x2:72', d: '2026-12-08' })], bo: [{ ...boB }, { ...boB, d: '2026-12-08' }], khop: [job({ k: 'tru:9', d: '2026-12-08' })] }, x = viecNgay(V, D);
  ok(x.viec.length === 1 && x.viec[0].k === 'x2:71' && x.bo.length === 1 && x.khop.length === 0, `N14a. lọc việc theo ngày (${J(x)})`);
  const r = R();
  eq(khoaTuSua(r, 'gio'), 'bla:901:20261207:111:1', 'N14b. khoaTuSua = bla:<người>:<ngày>:<vị trí>:<loại>');
  eq(['gio', 'khongca', 'them', 'thieu', 'tm', 'phieu', 'ma', 'bo'].map((l) => khoaTuSua(r, l).split(':').pop()), ['1', '2', '3', '4', '5', '6', '7', '8'], 'N14c. 8 loại tự sửa đánh số 1 – 8');
  const ks = [khoaTuSua(r, 'bo'), khoaGiuPhat(r), khoaGoLich(r), khoaPhieuGiu(r, 3), khoaKhongTm(r), khoaBoTich(D, 'gq:902:20261207:LHP'), khoaTuSua(R({ e: null, code: 'X77', kieu: 'hrm', ca: '' }), 'ma')];
  ok(ks.every((k) => KHOA_MAY_CHU.test(k)), `N14d. mọi khoá mới đúng dạng máy chủ nhận (${J(ks)})`);
  ok(ks.slice(0, 5).every((k) => /^bl[agpk]:\d+:20261207(:|$)/.test(k)), 'N14e. đoạn 8 số đầu tiên là ngày (máy chủ khoá theo ngày)'); }

// ---- N15 (phần việc 8): ngày đã chốt — sauTinh so số HRM bây giờ với số lúc chốt, gom phần "HRM đổi sau chốt", việc máy sửa lại được (kèm khoá dòng)
{ const r = R(), dg = dongKhoa(r), so0 = soChot([r], C0())[0], v = job();
  ok(sauTinh({ d: D, rows: [r], ctx: C0(), doc: null }) === null, 'N15a. chưa nạp sổ ngày → null');
  // lúc chốt: việc x2 tích (đích cộng 99.000), máy đã lập, HRM đã thấy; bây giờ HRM mất phiếu → đỏ, máy lập lại đúng việc trang đang tính
  const s = { ...so0, dich: { ...so0.dich, cong: 99000 }, viec: [v.k] }, may = [{ id: 81, k: v.k, loai: 'cong', nguon: 'x2', trang: 'da_thay', ngay: D }];
  const cx = C0({ V: { viec: [v], bo: [], khop: [] } }), t = sauTinh({ d: D, rows: [r], ctx: cx, doc: { so: [s], ls: [], may } });
  ok(t.n === 1 && t.dong[0].dong === dg && t.dong[0].trang === 'doi' && J(t.sua.get(dg)) === J([{ ...v, dong: dg }]) && t.list.length === 1, `N15b. phiếu x2 mất sau chốt → 1 dòng đỏ, máy lập lại (${J({ n: t.n, sua: [...t.sua] })})`);
  const t2 = sauTinh({ d: D, rows: [r], ctx: cx, doc: { so: [s], ls: [], may }, coFile: false });
  ok(t2.n === 0 && !t2.list.length && Array.isArray(t2.ls), `N15c. chưa có file HRM đủ phần tiền → không so (${J(t2.list)})`);
  // Máy gỡ lịch kiểu B (mục bỏ qua anh đã chọn) cũng là việc sửa lại được: phạt quay lại sau khi máy đã gỡ
  const rb = R({ e: 902, code: '902', kieu: 'hrm', web: null, hrm: H0({ gio: 0, luong: 0, phat: 200000, tu: 200000, vao: '', ra: '' }) }), db = dongKhoa(rb);
  const sb = { ...soChot([rb], C0())[0], dich: { gio: 0, cong: 0, tru: 0, phat: 0, tc: 0 }, viec: [boB.k] };
  const tb = sauTinh({ d: D, rows: [rb], ctx: C0({ V: { viec: [], bo: [boB], khop: [] } }), doc: { so: [sb], ls: [], may: [{ id: 82, k: boB.k, loai: 'lich', nguon: 'gq', trang: 'da_thay', ngay: D }] } });
  ok(tb.n === 1 && J(tb.sua.get(db)) === J([{ ...viecKieuB(boB), dong: db }]), `N15d. kiểu B: phạt quay lại → Máy gỡ lịch lại (${J([...tb.sua])})`); }

// ---- N16 (phần việc 11 — việc mang từ phần việc 5): khoản ngoài ca (nhập tay) không vào phép so ngày — máy đẩy khoản lên HRM sau Chốt ngày không làm ngày đỏ
{ const it = (trang) => [{ k: 'kt:41', loai: 'tay_c', cot: 'cong', tien: 50000, trang, tay: true, lyDo: 'thưởng' }];
  const ph = [{ tru: false, tien: 50000, ten: '', ghi: 'thưởng · M41', khop: 'khớp phiếu cộng nhập tay của web' }];
  const truoc = R({ web: W0({ cong: 50000 }), items: it('chua'), lechP: ['HRM chưa có phiếu cộng 50.000đ (nhập tay)'], lechPK: ['kt:41'], tt: 'phieu' });
  const sau = R({ web: W0({ cong: 50000 }), items: it('co'), hrm: H0({ cong: 50000, phieuDs: ph }) });
  const so = soChot([truoc], C0()), l = soSauChot({ so, nay: soChot([sau], C0()), may: [] });
  ok(l.length === 1 && l[0].trang === 'khop', `N16a. máy đẩy khoản lên HRM sau Chốt ngày → không đỏ (${J(l)})`);
  const moi = R({ e: 903, code: '903', ca: '', kieu: 'khoan', r: null, web: WN({ cong: 50000 }), items: it('co'), hrm: HT({ cong: 50000, phieuDs: ph }) });
  const l2 = soSauChot({ so, nay: soChot([sau, moi], C0()), may: [] });
  ok(l2.length === 2 && l2.every((x) => x.trang === 'khop'), `N16b. khoản thêm sau chốt vào ngày người đó không có ca → dòng khoản mới không đỏ (${J(l2)})`);
  const s2 = soChot([sau], C0())[0];
  ok(so[0].web.cong === 0 && so[0].dich.cong === 0 && s2.hrm.cong === 0 && s2.dich.cong === 0, `N16c. số lúc chốt không gồm khoản (${J(so[0])} · ${J(s2)})`); }

// ---- N16d/e (rà soát cuối 22/12, I4): trừ âm tiền (thiếu tiền đối soát ca — tệp 334: không khoá theo ngày) ghi SAU Chốt ngày, rồi lên HRM → ngày đã chốt không đỏ
{ const am = (trang) => [{ k: 'am:901:501:1', loai: 'am', cot: 'tru', tien: 30000, trang }];
  const phAm = [{ tru: true, tien: 30000, ten: '', ghi: 'Trừ âm tiền', khop: 'khớp trừ âm tiền của web' }];
  const truoc = R(), so = soChot([truoc], C0());
  const sau = R({ web: W0({ tru: 30000 }), items: am('chua'), lechP: ['HRM chưa có phiếu trừ 30.000đ (trừ âm tiền)'], lechPK: ['am:901:501:1'], tt: 'phieu' });
  const l = soSauChot({ so, nay: soChot([sau], C0()), may: [] });
  ok(l.length === 1 && l[0].trang === 'khop', `N16d. trừ âm tiền ghi sau Chốt ngày → ngày không đỏ (${J(l)})`);
  const len = R({ web: W0({ tru: 30000 }), items: am('co'), hrm: H0({ tru: 30000, phieuDs: phAm }) }), s3 = soChot([len], C0())[0];
  const l3 = soSauChot({ so, nay: soChot([len], C0()), may: [] });
  ok(l3.length === 1 && l3[0].trang === 'khop' && s3.web.tru === 0 && s3.hrm.tru === 0 && s3.dich.tru === 0, `N16e. phiếu trừ âm tiền lên HRM sau chốt → không đỏ, số lúc chốt không gồm âm tiền (${J(l3)} · ${J(s3)})`); }

// ---- N17. dòng nhiều chỗ: có một chỗ "anh tự sửa trên HRM" → cách của dòng là tu_sua (sau chốt: chờ anh sửa, không đỏ ngay) — buổi thử số thật 19/12
{ const ph = [{ tru: true, tien: 50000, ten: 'Phiếu thử', ghi: '', khop: '' }];
  const r = lechG(6, 4, false, { hrm: H0({ gio: 4, luong: 80000, tru: 50000, phieuDs: ph }) });
  const cx = C0({ duyet: new Set([r.gio.k, khoaTuSua(r, 'phieu')]) }), x = xuLy(r, cx);
  ok(x.con === 0 && x.cach === 'tu_sua', `N17a. giờ Theo HRM + phiếu HRM anh tự xoá → cách dòng tu_sua (${x.cach}, còn ${x.con})`);
  const so = soChot([r], cx), sau = soSauChot({ so, nay: soChot([r], cx), may: [] });
  ok(sau.length === 1 && sau[0].trang === 'cho_anh', `N17b. HRM chưa xoá phiếu → chờ anh sửa, không đỏ (${J(sau.map((y) => y.trang))})`);
  const y = xuLy(r, C0({ duyet: new Set([r.gio.k, khoaPhieuGiu(r, 0)]) }));
  ok(y.con === 0 && y.cach === 'duyet', `N17c. không chỗ nào tự sửa → giữ cách chỗ đầu (${y.cach})`); }

// ---- N18. người không lương (đã chọn Thử việc / Nghỉ việc) mà HRM tự phạt "Thiếu chấm công": anh tự sửa → đích chỉ bỏ phạt, giờ HRM giữ 0
//      (không thì đích ghi đủ giờ web — anh thêm giờ trên HRM là trả lương người không lương) — buổi thử số thật 19/12
{ const chuT = 'HRM chưa có ca này — thêm ca / bổ sung chấm công trên HRM', kt = khoaThu(901, D, 501), kv = khoaNghiViec(901, D, 501);
  const g = (o) => R({ hrm: HT({ phat: 200000, tu: 200000 }), lech: [], nhan: ['tv'], web: W0({ luong: 0, luongGoc: 115000 }), thu: { k: kt, chu: chuT, duyet: true, da: 1, het: false }, nv: { k: kv, chu: chuT, duyet: false }, tt: 'lech', ...o });
  const r = g({}), x = xuLy(r, C0({ duyet: new Set([kt, khoaTuSua(r, 'thieu')]) }));
  ok(x.con === 0 && x.dich.gio === 0 && x.dich.phat === 0, `N18a. Thử việc + anh tự sửa Thiếu chấm công → đích 0 giờ, bỏ phạt (${J(x.dich)}, còn ${x.con})`);
  { const x1 = xuLy(r, C0({ duyet: new Set([kt]) }));
    ok(x1.con === 0 && x1.dich.gio === 0 && x1.dich.phat === 0 && x1.cach === 'tu_sua', `N18a2. (gộp câu 22/12) đã chọn Thử việc → xong dòng luôn, đích 0 giờ, bỏ phạt (${J(x1.dich)}, còn ${x1.con}, ${x1.cach})`); }
  const v = g({ nhan: ['nv'], thu: undefined, nv: { k: kv, chu: chuT, duyet: true } }), y = xuLy(v, C0({ duyet: new Set([kv, khoaTuSua(v, 'thieu')]) }));
  ok(y.con === 0 && y.dich.gio === 0 && y.dich.phat === 0, `N18b. Nghỉ việc + anh tự sửa Thiếu chấm công → đích 0 giờ, bỏ phạt (${J(y.dich)}, còn ${y.con})`);
  const t = R({ hrm: HT({ phat: 200000, tu: 200000 }), lech: [chuT], thu: { k: kt, chu: chuT, duyet: false, da: 0, het: false }, nv: { k: kv, chu: chuT, duyet: false }, tt: 'lech' });
  const z = xuLy(t, C0({ duyet: new Set([khoaTuSua(t, 'them'), khoaTuSua(t, 'thieu')]) }));
  ok(z.con === 0 && z.dich.gio === 5.75 && z.dich.phat === 0, `N18c. người có lương: anh tự thêm + tự sửa → đích đủ giờ web, bỏ phạt (${J(z.dich)}, còn ${z.con})`); }

// ---- N19. "máy bỏ qua" việc thêm lịch của dòng nghỉ có phạt: khoản phạt web chỉ tính MỘT lần vào đích (không cộng cả việc bỏ qua lẫn phiếu chưa có) — buổi thử số thật 19/12
{ const it = [{ k: 'phat:77', loai: 'phat', cot: 'phat', tien: 200000, trang: 'chua' }];
  const r = R({ kieu: 'nghi', ly: 'bo_ca', nhan: ['nghi'], web: WN({ phat: 200000 }), hrm: HT(), items: it, lechP: ['HRM chưa có phạt 200.000đ (bỏ ca)'], lechPK: ['phat:77'], tt: 'phieu' });
  const bq = { k: 'lich:77', nguon: 'phat', e: 901, ma: '901', ten: 'Nhân viên Một', d: D, ca: 'Sáng', cs: 'LHP', vi: 'HRM không có hàng ca này — máy không thêm lịch' };
  const x0 = xuLy(r, C0({ bo: [bq] }));
  ok(x0.cho.length === 1 && x0.cho[0].loai === 'bo' && x0.cho[0].boDs.length === 1 && x0.cho[0].sot.length === 0, `N19a. phạt có việc bỏ qua → chỉ nằm ở việc bỏ qua (${J(x0.cho.map((c) => [c.loai, c.boDs?.length, c.sot?.length]))})`);
  const x = xuLy(r, C0({ bo: [bq], duyet: new Set([khoaTuSua(r, 'bo')]) }));
  ok(x.con === 0 && x.dich.phat === 200000, `N19b. anh tự làm trên HRM → đích phạt 200.000 một lần (${J(x.dich)})`);
  const y = xuLy(r, C0({ duyet: new Set([khoaTuSua(r, 'bo')]) }));
  ok(y.con === 0 && y.cho[0]?.sot.length === 1 && y.dich.phat === 200000, `N19c. không có việc máy → phiếu chưa có, đích phạt 200.000 (${J(y.dich)})`); }

// ---- X. Máy bù cả ca (anh Tiến chốt 22/12/2026): dòng đi làm mà HRM có lịch không chấm công, tự phạt — hai nút đầu nhóm "HRM không có ca" + "Thiếu chấm công"
{ const CHU_TCC = 'HRM chưa có ca này — thêm ca / bổ sung chấm công trên HRM';
  const rCa = (o = {}) => R({ e: 903, code: '903', name: 'Nhân viên Ba', cs: 'HS', ca: 'Chiều', r: 531, web: W0({ in: '12:30', out: '17:30', gio: 5, luong: 100000 }), hrm: HT({ tu: 200000, phat: 200000 }),
    thu: { k: khoaThu(903, D, 531), chu: CHU_TCC, duyet: false }, nv: { k: khoaNghiViec(903, D, 531), chu: CHU_TCC, duyet: false },
    lech: [CHU_TCC, 'HRM đang tự phạt 200.000đ (Thiếu chấm công) — bổ sung chấm công thì hết phạt'], tt: 'lech', ...o });
  const boCa = { k: 'ca:531:903', nguon: 'ca', e: 903, ma: '903', ten: 'Nhân viên Ba', d: D, ca: 'Chiều', cs: 'HS', tien: 200000,
    gio: { ben: 'ca', vao: '12:30', ra: '17:30', ca_hrm: 'Ca chiều', tg: '12:30 - 17:30' }, vi: 'HRM có lịch mà không chấm công ca này — anh chọn Máy bù cả ca' };
  const r = rCa(), kK = khoaBuCa(r, false), kP = khoaBuCa(r, true), HAI = ['Máy bù cả ca · không phạt', 'Máy bù cả ca · phạt quên 40.000đ'];
  // X1
  { const x = xuLy(r, C0({ bo: [boCa] })), g = (l) => x.cho.find((c) => c.loai === l);
    ok(g('them') && !g('thieu_cc') && g('them').ly === 'HRM không có ca · Thiếu chấm công' && J(g('them').nut.map((b) => [b.k, b.chu])) === J([[kK, HAI[0]], [kP, HAI[1]], [khoaThu(903, D, 531), 'Thử việc, không lương'], [khoaNghiViec(903, D, 531), 'Nghỉ việc, không lương'], [khoaTuSua(r, 'them'), 'Anh tự thêm trên HRM']]),
      `X1. một nhóm gộp "HRM không có ca · Thiếu chấm công": hai nút Máy bù cả ca đứng đầu, không còn "Anh tự sửa trên HRM" (${J(x.cho.map((c) => [c.loai, c.ly, chu(c)]))})`);
    ok(J(x.nut.slice(0, 2).map((b) => b.chu)) === J(HAI) && x.nut.filter((b) => b.k === kK).length === 1 && KHOA_MAY_CHU.test(kK) && KHOA_MAY_CHU.test(kP) && kK !== kP && /^blq:903:20261207:/.test(kK),
      `X1b. nút gộp một lần; khoá blq đúng dạng máy chủ nhận (${kK} ${kP})`);
    ok(!x.cho.some((c) => c.loai === 'bo') && !x.goi.length && x.con === 1 && !x.mk, 'X1c. mục mời không vào "máy bỏ qua"; chưa chọn → chưa có việc'); }
  // X2
  { const x = xuLy(r, C0({ bo: [boCa], duyet: new Set([kK]) }));
    ok(x.con === 0 && x.chon?.chu === '✓ Máy bù cả ca · không phạt' && x.cach === 'bu_ca' && J(x.goi) === J([viecBuCa(boCa, false)]) && x.dich.gio === 5 && x.dich.phat === 0,
      `X2. chọn không phạt → xong cả hai nhóm, một việc bù cả ca, đích giờ web, bỏ phạt 200.000đ (${J({ chon: x.chon, cach: x.cach, goi: x.goi, dich: x.dich })})`); }
  // X3
  { const x = xuLy(r, C0({ bo: [boCa], duyet: new Set([kP]) }));
    ok(x.con === 0 && x.chon?.chu === '✓ Máy bù cả ca · phạt quên 40.000đ' && x.cach === 'bu_ca_p' && x.goi.length === 1 && x.goi[0].gio.phat === true && x.dich.gio === 5 && x.dich.phat === 40000,
      `X3. chọn có phạt → việc có phạt, đích phạt 40.000đ (${J({ chon: x.chon, goi: x.goi, dich: x.dich })})`); }
  // X3b: phạt HRM tự phạt nằm ở dòng khác của người · ngày · quán (hai ca thiếu, 400.000đ ở dòng Sáng) → mỗi ca chọn bù bỏ 200.000đ ở dòng mang phạt
  { const rS = rCa({ ca: 'Sáng', r: 530, web: W0(), hrm: HT({ tu: 400000, phat: 400000 }) }), rC = rCa({ hrm: HT() }), rows = [rS, rC];
    const boS = { ...boCa, k: 'ca:530:903', ca: 'Sáng', gio: { ...boCa.gio, vao: '06:45', ra: '12:30', ca_hrm: 'Ca Sáng', tg: '06:45 - 12:30' } };
    const d1 = new Set([khoaBuCa(rC, false)]), d2 = new Set([khoaBuCa(rC, false), khoaBuCa(rS, true)]);
    const s1 = xuLy(rS, C0({ bo: [boS], duyet: d1, rows })), c1 = xuLy(rC, C0({ bo: [boCa], duyet: d1, rows })), s2 = xuLy(rS, C0({ bo: [boS], duyet: d2, rows })), c2 = xuLy(rC, C0({ bo: [boCa], duyet: d2, rows }));
    ok(s1.dich.phat === 200000 && c1.dich.phat === 0 && s2.dich.phat === 40000 && c2.dich.phat === 0 && c1.dich.gio === 5,
      `X3b. bỏ 200.000đ mỗi ca chọn bù ở dòng mang phạt (${J([s1.dich.phat, c1.dich.phat, s2.dich.phat, c2.dich.phat])})`); }
  // X4
  { const ly = { ...boCa, vi: 'HRM để lịch ở LL, web ghi HS — máy không bù, anh sửa tay trên HRM' }; delete ly.gio; delete ly.tien;
    const x = xuLy(r, C0({ bo: [ly] }));
    ok(!x.nut.some((b) => HAI.includes(b.chu)) && !x.cho.some((c) => c.loai === 'bo') && x.mk === 'Máy không bù: HRM để lịch ở LL, web ghi HS — máy không bù, anh sửa tay trên HRM' && x.con === 1,
      `X4. mục lý do → không có hai nút, không thêm nhóm "máy bỏ qua", ghi lý do xám (${J({ nut: chu(x), mk: x.mk, cho: x.cho.map((c) => c.loai) })})`); }
  // X5
  { const duyet = new Set([kK, kP]), x = xuLy(r, C0({ bo: [boCa], duyet }));
    ok(x.goi.length === 1 && x.goi[0].gio.phat === true && x.chon?.chu === '✓ Máy bù cả ca · phạt quên 40.000đ', `X5. bấm cả hai khoá → một việc, theo nút có phạt (${J(x.goi)})`);
    const cx = C0({ V: { viec: [], bo: [boCa], khop: [] }, duyet }), sc = soChot([r], cx)[0], gc = goiChot({ d: D, rows: [r], ctx: cx });
    ok(sc.viec.includes('ca:531:903') && sc.cach === 'bu_ca_p' && gc.p_moi.length === 1 && gc.p_moi[0].k === 'ca:531:903' && gc.p_moi[0].gio.phat === true && gc.p_moi[0].dong === sc.dong && gc.p_moi[0].loai === 'gio',
      `X5b. Chốt ngày gửi đúng một việc bù cả ca kèm khoá dòng (${J(gc.p_moi)})`);
    const so1 = { id: 7, k: 'ca:531:903', loai: 'gio', nguon: 'ca', ngay: D, ca: 'Chiều', cs: 'HS', tien: 200000, gio: { ...boCa.gio, phat: true }, trang: 'cho' };
    const g2 = goiChot({ d: D, rows: [r], ctx: cx, doc: { may: [so1] } }), g3 = goiChot({ d: D, rows: [r], ctx: C0({ V: { viec: [], bo: [boCa], khop: [] }, duyet: new Set([kK]) }), doc: { may: [so1] } });
    ok(!g2.p_moi.length && !g2.p_xoa.length && g3.p_moi.length === 1 && g3.p_moi[0].gio.phat === false && J(g3.p_xoa) === J([7]),
      `X5c. sổ đã có việc cùng số → không gửi lại; đổi sang không phạt rồi chốt lại → huỷ việc cũ, gửi việc mới (${J([g2.p_moi, g3.p_moi, g3.p_xoa])})`); }
  // X6: tên việc ở Lịch sử
  ok(tenViec({ k: 'ca:531:903', loai: 'gio', nguon: 'ca', gio: { ben: 'ca', vao: '12:30', ra: '17:30', phat: true } }) === 'bù cả ca 12:30–17:30 · phạt quên 40.000đ'
    && tenViec({ k: 'ca:531:903', loai: 'gio', nguon: 'ca', gio: { ben: 'ca', vao: '12:30', ra: '17:30', phat: false } }) === 'bù cả ca 12:30–17:30'
    && tenViec({ k: 'ca:531:903', loai: 'gio', nguon: 'ca', gio: { ben: 'ca', vao: '12:30', ra: '17:30' } }, true) === 'bù lại cả ca 12:30–17:30', 'X6. tên việc bù cả ca ở Lịch sử');
}

// ---- XG. gộp câu hỏi (anh Tiến 22/12/2026: "phần này có bị thừa không" → "Gộp, làm luôn đợt này"): dòng đi làm mà HRM không có ca VÀ thiếu chấm công (tự phạt)
//      chỉ hỏi MỘT câu "HRM không có ca · Thiếu chấm công" — chọn Thử việc / Nghỉ việc / Anh tự thêm trên HRM là xong dòng, máy coi như anh tự bỏ phạt trên HRM
{ const CHU_TCC = 'HRM chưa có ca này — thêm ca / bổ sung chấm công trên HRM';
  const r = R({ e: 903, code: '903', name: 'Nhân viên Ba', cs: 'HS', ca: 'Chiều', r: 531, web: W0({ in: '12:30', out: '17:30', gio: 5, luong: 100000 }), hrm: HT({ tu: 200000, phat: 200000 }),
    thu: { k: khoaThu(903, D, 531), chu: CHU_TCC, duyet: false }, nv: { k: khoaNghiViec(903, D, 531), chu: CHU_TCC, duyet: false },
    lech: [CHU_TCC, 'HRM đang tự phạt 200.000đ (Thiếu chấm công) — bổ sung chấm công thì hết phạt'], tt: 'lech' });
  const kt = khoaThu(903, D, 531), kv = khoaNghiViec(903, D, 531), kThem = khoaTuSua(r, 'them'), kSua = khoaTuSua(r, 'thieu');
  { const x = xuLy(r, C0());
    ok(x.cho.length === 1 && x.cho[0].loai === 'them' && x.ly === 'HRM không có ca · Thiếu chấm công' && J(chu(x)) === J(['Thử việc, không lương', 'Nghỉ việc, không lương', 'Anh tự thêm trên HRM']) && x.con === 1,
      `XG1. một câu hỏi, ba nút — không còn nút "Anh tự sửa trên HRM" thừa (${J({ ly: x.ly, nut: chu(x), con: x.con })})`); }
  { const x = xuLy(r, C0({ duyet: new Set([kThem]) }));
    ok(x.con === 0 && x.chon?.chu === '✓ Anh tự thêm trên HRM' && x.cach === 'tu_sua' && x.dich.gio === 5 && x.dich.phat === 0,
      `XG2. chọn Anh tự thêm trên HRM → xong dòng, đích đủ giờ web, bỏ phạt 200.000đ (${J({ chon: x.chon, cach: x.cach, dich: x.dich })})`); }
  for (const [ten, k, chuC] of [['Thử việc', kt, 'Thử việc, không lương'], ['Nghỉ việc', kv, 'Nghỉ việc, không lương']]) {
    const cx = C0({ duyet: new Set([k]) }), x = xuLy(r, cx);
    ok(x.con === 0 && x.chon?.chu === `✓ ${chuC} · anh tự bỏ phạt 200.000đ trên HRM` && x.cach === 'tu_sua' && x.dich.gio === 0 && x.dich.phat === 0,
      `XG3. chọn ${ten} → xong dòng, đích 0 giờ, bỏ phạt; chữ nhắc anh tự bỏ phạt trên HRM (${J({ chon: x.chon, cach: x.cach, dich: x.dich })})`);
    const sau = soSauChot({ so: soChot([r], cx), nay: soChot([r], cx), may: [] });
    ok(sau.length === 1 && sau[0].trang === 'cho_anh', `XG3b. ${ten}: sau Chốt ngày HRM chưa bỏ phạt → "chờ anh sửa", không đỏ (${J(sau.map((y) => y.trang))})`); }
  { const a = xuLy(r, C0({ duyet: new Set([kt, kSua]) })), b = xuLy(r, C0({ duyet: new Set([kt]) })), c = xuLy(r, C0({ duyet: new Set([kThem, kSua]) })), e = xuLy(r, C0({ duyet: new Set([kThem]) }));
    ok(a.con === 0 && J(a.dich) === J(b.dich) && a.cach === b.cach && c.con === 0 && J(c.dich) === J(e.dich) && c.cach === e.cach,
      `XG4. ngày đã chọn theo cách cũ (thêm khoá "tự sửa Thiếu chấm công") → cùng số đích, cùng cách (${J([a.dich, b.dich, c.dich, e.dich])})`); }
  { const x = xuLy(r, C0({ duyet: new Set([kSua]) }));
    ok(x.con === 1 && J(chu(x)) === J(['Thử việc, không lương', 'Nghỉ việc, không lương', 'Anh tự thêm trên HRM']), `XG5. chỉ có khoá cũ "tự sửa Thiếu chấm công" → vẫn phải chọn câu gộp (${J({ con: x.con, nut: chu(x) })})`); }
  { const t = R({ hrm: HT({ phat: 200000, tu: 200000 }), lech: ['HRM đang tự phạt 200.000đ (Thiếu chấm công) — bổ sung chấm công thì hết phạt'], tt: 'lech' }), x = xuLy(t, C0());
    ok(x.cho.length === 1 && x.cho[0].loai === 'thieu_cc' && x.ly === 'Thiếu chấm công' && J(chu(x)) === J(['Anh tự sửa trên HRM']), `XG6. chỉ thiếu chấm công (không có câu HRM không có ca) → giữ câu "Thiếu chấm công" như cũ (${J({ ly: x.ly, nut: chu(x) })})`); }
}

// ---- NM. người mới — 2 ngày thử việc (anh Tiến 23/12/2026, chọn bằng nút: 2 ngày đi làm đầu tiên · không lương · chỉ đánh dấu, anh vẫn bấm · chỉ khi HRM không có công)
//      ctx.moi = app_bln_nguoi_moi: { id người: [ngày đi làm thứ 1, ngày thứ 2] }
{ const chuT = 'HRM chưa có ca này — thêm ca / bổ sung chấm công trên HRM', kt = khoaThu(901, D, 501), kv = khoaNghiViec(901, D, 501);
  const r = R({ hrm: null, lech: [chuT], thu: { k: kt, chu: chuT, duyet: false, da: 0, het: false }, nv: { k: kv, chu: chuT, duyet: false }, tt: 'lech' });
  const x1 = xuLy(r, C0({ moi: { 901: [D, '2026-12-08'] } })), x2 = xuLy(r, C0({ moi: { 901: ['2026-12-06', D] } }));
  ok(x1.goiY === 'Người mới — ngày thử việc thứ 1/2 (2 ngày đầu không lương)' && x2.goiY === 'Người mới — ngày thử việc thứ 2/2 (2 ngày đầu không lương)',
    `NM1. ngày đi làm thứ 1 / thứ 2 của người mới, HRM không có ca → chữ gợi ý (${J([x1.goiY, x2.goiY])})`);
  ok(J(x1.nut.map((b) => [b.chu, !!b.goiY])) === J([['Thử việc, không lương', true], ['Nghỉ việc, không lương', false], ['Anh tự thêm trên HRM', false]]) && x1.chon === null && x1.con === 1,
    `NM2. chỉ làm nổi nút Thử việc, KHÔNG tự chọn — anh vẫn bấm (${J({ nut: x1.nut, chon: x1.chon, con: x1.con })})`);
  const x3 = xuLy(r, C0({ moi: { 901: ['2026-12-05', '2026-12-06'] } })), x4 = xuLy(r, C0()), x5 = xuLy(r, C0({ moi: { 902: [D] } }));
  ok(!x3.goiY && !x4.goiY && !x5.goiY && !x3.nut.some((b) => b.goiY), `NM3. ngày thứ 3 trở đi / không có số người mới / người khác → không gợi ý (${J([x3.goiY, x4.goiY, x5.goiY])})`);
  const da = xuLy({ ...r, lech: [], thu: { ...r.thu, duyet: true }, nhan: ['tv'], web: W0({ luong: 0, luongGoc: 115000 }) }, C0({ duyet: new Set([kt]), moi: { 901: [D] } }));
  ok(!da.goiY && da.chon?.chu === '✓ Thử việc, không lương', `NM4. đã bấm Thử việc → không còn chữ gợi ý (${J(da.goiY)})`);
  const het = xuLy({ ...r, thu: { ...r.thu, het: true, da: 2 } }, C0({ moi: { 901: [D] } }));
  ok(het.goiY === 'Người mới — ngày thử việc thứ 1/2, nhưng đã tích đủ 2 lần Thử việc trong tháng' && !chu(het).includes('Thử việc, không lương'),
    `NM5. người mới mà đã hết lượt tích Thử việc → ghi rõ, không có nút (${J(het.goiY)})`);
  const coCong = xuLy(R({ hrm: H0(), lech: [] }), C0({ moi: { 901: [D] } }));
  ok(!coCong.goiY, `NM6. HRM đã có công (HRM trả lương) → không gợi ý (${J(coCong.goiY)})`); }

// ---- CC. tiền HRM tự phạt đã chia theo ca (29/12/2026): nghỉ 2 ca, mỗi dòng mang 200.000đ + việc gỡ lịch của chính ca đó → số đích của CẢ HAI dòng về 0
//      (trước 29/12 cả 400.000đ nằm ở một dòng: gỡ hai ca xong số đích dòng đó vẫn còn 200.000đ)
{ const chuP = 'HRM tự phạt 200.000đ (Thiếu chấm công) mà web không phạt — xoá ca / xoá phạt trên HRM, hoặc ghi phạt trên web';
  const ng = (ca, cover) => R({ kieu: 'nghi', ca, r: null, cover, ly: 'tu_tim', nghiDuyet: true, nghiPhat: 0, nhan: ['nghi'], web: WN(), hrm: HT({ tu: 200000, phat: 200000, tuCa: true }), lech: [chuP], tt: 'lech' });
  const rows = [ng('Chiều', 21), ng('Tối', 22)], viec = [job({ k: 'go:21', loai: 'lich', nguon: 'go', ca: 'Chiều', tien: 200000 }), job({ k: 'go:22', loai: 'lich', nguon: 'go', ca: 'Tối', tien: 200000 })];
  const xl = nhomNgay(rows, C0({ viec })).flatMap((b) => b.cs.flatMap((c) => c.xl));
  ok(xl.length === 2 && xl.every((x) => x.nhom === 'a' && x.con === 0 && x.tich.length === 1 && x.tich[0].bat && x.dich.phat === 0), 'CC1. hai ca nghỉ, mỗi ca một việc gỡ lịch: cả hai dòng nhóm máy sửa, số đích phạt = 0');
  // bù cả ca khi tiền phạt đã chia: chỉ dòng chọn Máy bù cả ca mới bỏ 200.000đ của chính nó
  const lam = (ca, r) => R({ ca, r, hrm: HT({ tu: 200000, phat: 200000, tuCa: true }), lech: ['HRM đang tự phạt 200.000đ (Thiếu chấm công) — bổ sung chấm công thì hết phạt'], tt: 'lech' });
  const a = lam('Chiều', 601), b = lam('Tối', 602), bo = (r) => [{ k: `ca:${r.r}:901`, nguon: 'ca', e: 901, ma: '901', ten: '', d: D, ca: r.ca, cs: 'LHP', tien: 200000, gio: { ben: 'ca', vao: '06:45', ra: '12:30', ca_hrm: 'Ca', tg: '' }, vi: 'mời' }];
  const duyet = new Set([khoaBuCa(a, false)]), xa = xuLy(a, C0({ duyet, bo: bo(a), rows: [a, b] })), xb = xuLy(b, C0({ duyet, bo: bo(b), rows: [a, b] }));
  ok(xa.dich.phat === 0 && xb.dich.phat === 200000, 'CC2. phạt đã chia theo ca: dòng chọn Máy bù cả ca hết phạt, dòng ca kia (chưa chọn) vẫn giữ 200.000đ'); }

// ---- FT. người lương tháng không vào số chênh đầu ca / cả ngày, ghi riêng (anh Tiến 29/12/2026)
{ const ft = R({ e: 911, code: '911', r: 511, nhan: ['ft'], web: W0({ luong: null, muc: null }), hrm: H0({ gio: 8, luong: 241379, thuc: 241379 }) });
  const rows = [R({ web: W0({ luong: 115000 }), hrm: H0({ luong: 100000, thuc: 100000 }) }), ft], N = nhomNgay(rows, C0()), c = congNgay(rows, C0()), s = N.find((b) => b.ca === 'Sáng').dau;
  ok(s.web === 115000 && s.hrm === 100000 && s.chenh === -15000 && s.ftNguoi === 1 && s.ftHrm === 241379 && s.nguoi === 2, 'FT1. đầu ca: chênh chỉ so lương giờ, lương tháng ghi riêng');
  ok(c.web === 115000 && c.hrm === 100000 && c.chenh === -15000 && c.ftNguoi === 1 && c.ftHrm === 241379 && c.nguoi === 2 && c.cs.find((x) => x.cs === 'LHP').hrm === 100000, 'FT2. cả ngày + theo cơ sở: lương tháng không vào chênh'); }

// ---- LO. việc máy LỖI (rà soát 31/12 lần 5): xếp theo việc ngày đó NAY còn muốn — chỉ 'thu' mới Thử lại; gỡ lịch một phần → anh làm trên HRM;
//      việc dòng không cần nữa → không phải làm gì. Số việc máy của ngày chưa chốt tính theo sổ máy (không đếm việc máy đã làm / đã nhận sớm / lỗi)
{ const sx = (o = {}) => ({ id: 31, k: 'x2:71', loai: 'cong', nguon: 'x2', e: 901, ma: '901', ten: 'Nhân viên Một', ngay: D, ca: 'Sáng', cs: 'LHP', tien: 99000, gc: 'ghi chú thử', trang: 'loi', som: false, loi: 'HRM báo lỗi', ...o });
  const v = [job()], vG = (gio) => job({ k: 'gio:501:901', loai: 'gio', nguon: 'quen', tien: 20000, gio: { ben: 'ra', gio, cu: '', ca_hrm: 'Ca Sáng' } });
  const sG = (gio, o = {}) => sx({ id: 32, k: 'gio:501:901', loai: 'gio', nguon: 'quen', tien: 20000, gio: { ben: 'ra', gio, cu: '', ca_hrm: 'Ca Sáng' }, ...o });
  const sQ = (go, o = {}) => sx({ id: 33, k: boB.k, loai: 'lich', nguon: 'gq', e: 902, ma: '902', ca: '', tien: 400000, go, ...o });   // lúc gửi máy HRM phạt 2 ca (400.000đ)
  // LO1. cách của từng việc lỗi
  eq([cachLoi(sx(), v), cachLoi(sx({ tien: 120000 }), v), cachLoi(sx(), []), cachLoi(sx({ k: 'tru:9', loai: 'tru', nguon: 'tru' }), v)], ['thu', 'doi', 'khong', 'khong'],
    'LO1a. lỗi: còn cần cùng số → thu · số khác → doi · dòng không cần → khong');
  eq([cachLoi(sx({ trang: 'loi_xoa' }), v), cachLoi(sx({ trang: 'loi_xoa' }), []), cachLoi(sx({ trang: 'loi_xoa', tien: 5000 }), v)], ['xem', 'thu', 'thu'],
    'LO1b. hoàn lại lỗi: dòng lại cần đúng việc đó → xem · không cần / cần số khác → thu');
  eq([cachLoi(sG('12:00'), [vG('12:30')]), cachLoi(sG('12:30'), [vG('12:30')]), cachLoi(sG('12:00'), [])], ['cu', 'thu', 'khong'], 'LO1c. bù giờ lỗi: dòng cần giờ khác → cu (Chốt ngày giữ việc cũ) · cùng → thu · bỏ tích → khong');
  const vq = [viecKieuB(boB)];
  // rà soát lần 6: dòng không còn cho máy gỡ mà HRM vẫn phạt ở quán (việc gq ở "bỏ qua" — anh chọn Giữ phạt HRM / Máy gỡ lịch) → go_lai; HRM không còn phạt (gỡ hết) → go_xong
  eq([cachLoi(sQ([{ ca: 'Sáng' }]), vq), cachLoi(sQ([{ ca: 'Sáng' }]), [], { V: { viec: [], bo: [boB], khop: [] } }), cachLoi(sQ([{ ca: 'Sáng' }]), [], { V: { viec: [viecKieuB(boB)], bo: [], khop: [] } }),
    cachLoi(sQ([{ ca: 'Sáng' }]), []), cachLoi(sQ([], { tien: 200000 }), vq), cachLoi(sQ([]), [])], ['godo', 'go_lai', 'go_lai', 'go_xong', 'thu', 'khong'],
    'LO1d. gỡ mọi lịch: đã gỡ một phần rồi lỗi → godo (còn cần) / go_lai (dòng nay không cho máy gỡ mà HRM vẫn phạt) / go_xong (HRM không còn phạt) · chưa gỡ ca nào → thu / khong');
  // LO1d2 (rà soát lần 7): anh đã thêm lại các ca máy gỡ (HRM phạt lại đủ như lúc gửi máy: tiền mục gq ≥ tiền việc lỗi) → go_du (không phải làm gì; trước: go_lai — ngày đỏ mãi);
  //       mục không mang tiền (máy bỏ qua vì lý do khác) → go_lai như cũ. Rà soát lần 8: chỉ khi file HRM trang đang so lấy SAU lúc máy báo lỗi (o.at > lam_luc) —
  //       lượt máy lỗi thì dừng, không lấy file mới → file trên web thường là file TRƯỚC lúc máy gỡ, vẫn ghi đủ tiền phạt (lần 7 ra go_du ngay sau khi lỗi)
  { const LUC = '2026-12-07 23:30:00', MOI = '2026-12-08 09:00:00', CU = '2026-12-07 22:00:00', q = (tien, at, o = {}) => cachLoi(sQ([{ ca: 'Sáng' }], { lam_luc: LUC, ...o }), [], { V: { viec: [], bo: [{ ...boB, tien }], khop: [] }, at });
    eq([q(400000, MOI), q(600000, MOI), q(undefined, MOI), q(400000, CU), q(400000, LUC), q(400000, ''), q(400000, undefined), q(400000, MOI, { lam_luc: undefined }), q(200000, MOI)],
      ['go_du', 'go_du', 'go_lai', 'go_lai', 'go_lai', 'go_lai', 'go_lai', 'go_lai', 'go_lai'],
      'LO1d2. gỡ một phần rồi lỗi, HRM nay phạt lại đủ theo file lấy SAU lúc lỗi → go_du · mục không có tiền / file trước hoặc đúng lúc lỗi / không biết giờ file / không biết lúc lỗi / phạt chưa đủ → go_lai'); }
  // LO1d3 (rà soát lần 8). fileSau: 'loi' so với lam_luc, 'loi_xoa' so với xoa_luc (không lấy giờ kia thay)
  ok(fileSau({ at: '2026-12-08 09:00:00' }, { trang: 'loi', lam_luc: '2026-12-08 08:59:59' }) && !fileSau({ at: '2026-12-08 09:00:00' }, { trang: 'loi', lam_luc: '2026-12-08 09:00:00' })
    && fileSau({ at: '2026-12-08 09:00:00' }, { trang: 'loi_xoa', xoa_luc: '2026-12-08 08:00:00', lam_luc: '2026-12-08 10:00:00' }) && !fileSau({ at: '2026-12-08 09:00:00' }, { trang: 'loi_xoa', lam_luc: '2026-12-08 08:00:00' })
    && !fileSau({ at: '2026-12-08 09:00:00' }, { trang: 'loi', xoa_luc: '2026-12-08 08:00:00' }) && !fileSau({}, { trang: 'loi', lam_luc: '2026-12-08 08:00:00' }) && !fileSau(null, null),
    'LO1d3. fileSau: lỗi so với lam_luc, hoàn lại lỗi so với xoa_luc; bằng giờ / thiếu giờ → false');
  // LO1d4 (rà soát lần 8). gioFile: muộn hơn giữa giờ lưu file và lần máy lấy file cuối (lấy mà HRM không đổi thì không lưu lại file); tháng đang chốt bảng công → bỏ lần
  //       lấy (có thể là 'da_chot': HRM đã khác mà không ghi đè); đã Mở lại → chỉ tính lần lấy SAU lúc Mở lại
  { const A = '2026-12-08 09:00:00', LAY = '2026-12-09 08:31:00';
    eq([gioFile({ at: A, lay: LAY }), gioFile({ at: LAY, lay: A }), gioFile({ at: A }), gioFile({ lay: LAY }), gioFile({}), gioFile(),
      gioFile({ at: A, lay: LAY, khoa: { qua_han: true, mo: false } }), gioFile({ at: A, lay: LAY, khoa: { qua_han: true, mo: true, luc: '2026-12-09 07:00:00' } }),
      gioFile({ at: A, lay: LAY, khoa: { qua_han: true, mo: true, luc: '2026-12-09 10:00:00' } }), gioFile({ at: A, lay: LAY, khoa: { qua_han: false, mo: false } }),
      gioFile({ at: null, lay: null, khoa: null })],
      [LAY, LAY, A, LAY, '', '', A, LAY, A, LAY, ''],
      'LO1d4. gioFile: muộn hơn giữa giờ file và lần lấy cuối · tháng đang chốt bảng công → bỏ lần lấy · đã Mở lại → chỉ lần lấy sau lúc Mở lại'); }
  // LO1d5 (rà soát lần 9 + 10 — máy chủ tệp 370). khop = nk_thang[tháng].tinh_khop (lần máy Tính lại lương cuối mà sau đó máy lấy file khớp file trên web) có thì
  //       dùng nó, cả lúc tháng đang chốt bảng công — KHÔNG dùng giờ lấy (lay) nữa; null / rỗng = chưa có → chỉ giờ file; undefined (máy chủ cũ) → luật lần 8
  { const A = '2026-12-08 09:00:00', LAY = '2026-12-09 08:31:00', TK = '2026-12-08 20:00:00', KH = { qua_han: true, mo: false };
    eq([gioFile({ at: A, lay: LAY, khop: TK }), gioFile({ at: A, lay: LAY, khop: null }), gioFile({ at: A, lay: LAY, khop: LAY, khoa: KH }),
      gioFile({ at: A, lay: LAY, khop: TK, khoa: KH }), gioFile({ at: LAY, khop: A }), gioFile({ khop: TK }), gioFile({ at: A, lay: LAY, khoa: KH, khop: undefined }),
      gioFile({ at: A, lay: LAY, khop: '' })],
      [TK, A, LAY, TK, LAY, TK, A, A],
      'LO1d5. gioFile với tinh_khop (tệp 370): dùng tinh_khop cả lúc tháng đang chốt bảng công, không dùng giờ lấy · null / rỗng → giờ file · không có khoá → luật cũ');
    ok(tinhKhopOf({ lay: LAY, tinh_khop: TK }) === TK && tinhKhopOf({ lay: LAY, tinh_khop: null }) === null && tinhKhopOf({ lay: LAY }) === undefined
      && tinhKhopOf({ lay: LAY, lay_ghi: LAY }) === undefined && tinhKhopOf(undefined) === undefined && tinhKhopOf(null) === undefined && tinhKhopOf('x') === undefined,
      'LO1d5b. tinhKhopOf: có khoá tinh_khop → giá trị (null giữ null) · không khoá / khoá lay_ghi của bản 370 lần 9 / không phải object → undefined'); }
  // LO1d6 (rà soát lần 10 — tình huống của vòng soát): file lưu 02/01 08:33; máy gỡ một phần rồi lỗi 02/01 10:00 (gq) / hoàn lại lỗi cùng lúc (HRM vẫn có đúng việc —
  //       V.khop); tháng đã Chốt tháng (máy không Tính lại lương):
  //   (a) lần Tính lại cuối 02/01 08:31 (trước lỗi), sau Chốt tháng lấy "HRM không đổi" 03/01 08:34 → tinh_khop vẫn 02/01 08:31 → go_lai / xem
  //       (lần 9 lấy giờ lấy 03/01 → go_du / da_co "không phải làm gì" sai: file y hệt số lần Tính lại TRƯỚC lúc lỗi)
  //   (b) Tính lại 02/01 20:00 (sau lỗi, tháng còn mở) rồi lấy khớp, sau Chốt tháng lấy "HRM không đổi" 05/01 → tinh_khop 02/01 20:00 → go_du / da_co (lý do lần 9: không đỏ lại)
  //   (c) máy chủ cũ (không có khoá) tháng đang chốt → bỏ lần lấy → go_lai / xem
  { const AT = '2027-01-02 08:33:00', LUC = '2027-01-02 10:00:00', KH = { qua_han: true, mo: false };
    const at = (nk) => gioFile({ at: AT, lay: nk.lay, khop: tinhKhopOf(nk), khoa: KH });
    const go = (nk) => cachLoi(sQ([{ ca: 'Sáng' }], { lam_luc: LUC }), [], { V: { viec: [], bo: [{ ...boB, tien: 400000 }], khop: [] }, at: at(nk) });
    const xo = (nk) => cachLoi(sx({ trang: 'loi_xoa', xoa_luc: LUC }), [], { V: { viec: [], bo: [], khop: [job()] }, at: at(nk) });
    const a = { tinh: '2027-01-02 08:31:00', lay: '2027-01-03 08:34:00', tinh_khop: '2027-01-02 08:31:00' },
      b = { tinh: '2027-01-02 20:00:00', lay: '2027-01-05 08:34:00', tinh_khop: '2027-01-02 20:00:00' }, c = { tinh: '2027-01-02 20:00:00', lay: '2027-01-05 08:34:00' };
    eq([go(a), xo(a), go(b), xo(b), go(c), xo(c), at(a), at(b)], ['go_lai', 'xem', 'go_du', 'da_co', 'go_lai', 'xem', AT, b.tinh_khop],
      'LO1d6. tháng đã Chốt tháng: lần Tính lại cuối trước lúc lỗi, lấy "HRM không đổi" sau đó (không Tính lại) → go_lai / xem · Tính lại sau lỗi rồi lấy khớp → go_du / da_co (giữ sau Chốt tháng) · máy chủ cũ → go_lai / xem'); }
  ok(goMotPhan(sQ([{ ca: 'Sáng' }])) && !goMotPhan(sQ([])) && !goMotPhan(sQ([{ ca: 'Sáng' }], { trang: 'cho' })) && !goMotPhan(sx({ go: [{ ca: 'Sáng' }] })), 'LO1e. goMotPhan chỉ cho việc gq lỗi đã gỡ một phần');
  ok(['thu', 'godo', 'go_lai', 'xem', 'cu', 'doi'].every((c) => LOI_CAN.has(c)) && ['khong', 'hoan', 'go_xong', 'go_du', 'da_co'].every((c) => !LOI_CAN.has(c)), 'LO1f. việc anh phải làm: thu, godo, go_lai, xem, cu, doi (không: khong, hoan, go_xong, go_du, da_co)');
  ok(['godo', 'go_lai', 'go_xong', 'go_du', 'xem', 'da_co', 'cu', 'doi', 'hoan', 'khong'].every((c) => chuLoi(c, sQ([{ ca: 'Chiều' }])).length > 20) && /đã gỡ: Chiều/.test(chuLoi('godo', sQ([{ ca: 'Chiều' }]))) && /gỡ nốt trên HRM/.test(chuLoi('godo', {}))
    && /thêm lại trên HRM/.test(chuLoi('go_lai', {})) && ['go_xong', 'go_du', 'da_co'].every((c) => /không phải làm gì/.test(chuLoi(c, {}))) && /không Thử lại/.test(chuLoi('khong', {})) && chuLoi('thu', {}) === ''
    && /anh xem trên HRM/.test(chuLoi('xem', {})) && /thiếu thì lập tay/.test(chuLoi('xem', {})) && /lập xong \(hoặc HRM đã có\)/.test(chuLoi('xem', {})) && !/HRM đang thiếu/.test(chuLoi('xem', {}))
    && /Chủ Mở lại ngày rồi Chốt ngày lại/.test(chuLoi('doi', {})),
    'LO1g. chữ dẫn cho mọi cách khác Thử lại; gỡ một phần ghi ca đã gỡ; xem → anh xem trên HRM (thiếu thì lập tay — rà soát lần 8: không khẳng định HRM thiếu); số khác → Chủ Mở lại ngày');
  // LO1g2 (rà soát lần 9 + 10). mọi lời bảo anh làm tay trên HRM kèm cách cho web thấy — tháng còn mở: bấm "Lấy lại số liệu HRM" ở đầu trang (máy Mac có tiện ích HRM);
  //       tháng đã Chốt tháng (o.thang): máy không Tính lại lương nên Chủ Mở lại tháng trước rồi mới bấm, xong Chốt tháng lại (lần 9 bảo bấm luôn — file không đổi, việc
  //       vẫn đỏ). go_lai không khẳng định "HRM vẫn phạt" (file đang so có thể từ trước lúc máy lỗi); lời "không phải làm gì" / doi, hoan, thu tháng còn mở không kèm
  { const LL = /bấm "Lấy lại số liệu HRM" ở đầu trang \(máy Mac có tiện ích HRM\) để web thấy/,
      KL = /Chủ Mở lại tháng, bấm "Lấy lại số liệu HRM" ở đầu trang \(máy Mac có tiện ích HRM\) để web thấy rồi Chốt tháng lại — tháng đang Chốt tháng thì máy không Tính lại lương trên HRM/,
      t = (c, o) => chuLoi(c, sQ([{ ca: 'Chiều' }]), o), K = { thang: true };
    const mo = [t('godo'), t('go_lai'), t('xem'), t('cu')], khoa = [t('godo', K), t('go_lai', K), t('xem', K), t('cu', K), t('thu', K), t('thu', { thang: true, chua: true }), t('doi', K), t('hoan', K)],
      khong = [t('go_xong'), t('go_du'), t('da_co'), t('khong'), t('doi'), t('hoan'), t('thu'), t('go_xong', K), t('go_du', K), t('da_co', K), t('khong', K)];
    ok(mo.every((x) => LL.test(x) && !/Mở lại tháng/.test(x)) && khoa.every((x) => KL.test(x)) && !khong.some((x) => LL.test(x))
      && /gỡ xong thì bấm/.test(t('godo')) && /gỡ xong thì Chủ Mở lại tháng/.test(t('godo', K)) && /làm xong \(hoặc đã làm rồi\) thì bấm/.test(t('go_lai'))
      && /sửa xong thì bấm/.test(t('cu')) && /theo file HRM đang so, quán này vẫn còn phạt/.test(t('go_lai')) && !/\(HRM vẫn phạt ở quán này\)/.test(t('go_lai')),
      `LO1g2. làm tay trên HRM → tháng mở: "bấm Lấy lại số liệu HRM… để web thấy" · tháng đã chốt: "Chủ Mở lại tháng, bấm … rồi Chốt tháng lại" (thiếu mở: ${mo.filter((x) => !LL.test(x) || /Mở lại tháng/.test(x)).length}, thiếu chốt: ${khoa.filter((x) => !KL.test(x)).map((x) => x.slice(0, 50)).join(' | ') || 0}; thừa: ${khong.filter((x) => LL.test(x)).length})`); }
  // LO1h. tháng đã Chốt tháng (rà soát lần 6): chữ dẫn không bảo bấm Thử lại / Chốt ngày khi máy chủ chặn — Chủ Mở lại tháng trước, hoặc sửa tay trên HRM
  { const t = (c, o) => chuLoi(c, {}, o);
    ok(/Mở lại tháng rồi bấm Thử lại/.test(t('thu', { thang: true })) && /Mở lại tháng, Chốt ngày rồi bấm Thử lại/.test(t('thu', { thang: true, chua: true })) && /sửa tay trên HRM/.test(t('thu', { thang: true }))
      && /Mở lại tháng, Mở lại ngày/.test(t('doi', { thang: true })) && !/Mở lại tháng/.test(t('doi', {})) && /Mở lại tháng rồi Chốt ngày/.test(t('hoan', { thang: true })) && /không phải bấm gì/.test(t('hoan', {})),
    `LO1h. tháng đã Chốt tháng: chữ dẫn Thử lại / số khác / hoàn lại ghi Chủ Mở lại tháng trước (${t('thu', { thang: true, chua: true })})`); }
  // LO1i. hoàn lại lỗi mà dòng lại cần đúng việc đó (rà soát lần 6 — F1): trên trang việc đó KHÔNG nằm trong danh sách gửi máy (HRM còn phiếu → V.khop; HRM thiếu phiếu →
  //       ô tích bị ctx.hoan đánh dấu hoàn lại) → xét cả V.viec / V.khop: HRM thiếu (V.viec) → 'xem' (Thử lại = máy xoá phiếu dòng đang cần; anh lập tay);
  //       HRM còn đúng phiếu (V.khop) → 'da_co' (rà soát lần 7: không phải làm gì — trước 'xem', ngày đỏ mãi); Chủ đã bỏ tích ô đó / số khác → 'thu'
  //       Rà soát lần 8: 'da_co' chỉ khi file lấy SAU lúc hoàn lại lỗi (o.at > xoa_luc) — file trước lúc đó (máy có thể đã xoá phiếu rồi mới lỗi) → 'xem'
  { const XL = '2026-12-07 23:30:00', MOI = '2026-12-08 09:00:00', sL = sx({ trang: 'loi_xoa', xoa_luc: XL }), Vk = { viec: [], bo: [], khop: [job()] }, Vv = { viec: [job()], bo: [], khop: [] };
    eq([cachLoi(sL, [], { V: Vk, d: D, at: MOI }), cachLoi(sL, [], { V: Vv, d: D, at: MOI }), cachLoi(sL, [], { V: Vv, d: D, at: MOI, boTich: new Set([khoaBoTich(D, 'x2:71')]) }),
      cachLoi(sx({ trang: 'loi_xoa', tien: 5000, xoa_luc: XL }), [], { V: Vk, d: D, at: MOI }), cachLoi(sL, [], { V: { viec: [], bo: [], khop: [] }, d: D, at: MOI }),
      cachLoi(sL, [], { V: Vk, d: D, at: '2026-12-07 20:00:00' }), cachLoi(sL, [], { V: Vk, d: D }), cachLoi(sx({ trang: 'loi_xoa' }), [], { V: Vk, d: D, at: MOI }),
      cachLoi(sL, [], { V: Vk, d: D, at: '2026-12-07 20:00:00', boTich: new Set([khoaBoTich(D, 'x2:71')]) })],
      ['da_co', 'xem', 'thu', 'thu', 'thu', 'xem', 'xem', 'xem', 'thu'],
      'LO1i. hoàn lại lỗi: HRM còn phiếu (V.khop) theo file SAU lúc lỗi → da_co · việc còn trong V.viec (HRM thiếu) → xem · Chủ bỏ tích / số khác / không còn → thu · V.khop mà file trước lúc lỗi / không biết giờ file / không biết lúc lỗi → xem (bỏ tích vẫn thu)'); }
  // LO2. ngày CHƯA chốt (sổ của ngày): viecNgayTt / loiNgay / mayDem
  const cx = C0({ V: { viec: [job()], bo: [], khop: [] } }), rows = [rX2()], dg = soChot(rows, cx)[0].dong, may = (L) => ({ ls: [], khoa: [], may: L.map((x) => ({ dong: dg, ...x })) });
  const M = (L, c = cx) => mayDem({ d: D, rows, ctx: c, doc: may(L), nCu: 7 }), Lo = (L, c = cx, chot = false) => loiNgay({ d: D, rows, ctx: c, doc: may(L), chot }).map((y) => `${y.s.id}:${y.cach}`).join();
  eq([M([]), M([sx({ trang: 'cho' })]), M([sx({ trang: 'cho', som: true })]), M([sx({ trang: 'da_lam' })])].map((m) => m.may), [1, 1, 0, 0],
    'LO2a. việc máy của ngày: chưa vào sổ / chờ Chốt ngày → 1 · máy đã nhận sớm / đã làm → 0');
  const m1 = M([sx()]); ok(m1.so && m1.may === 0 && m1.loi === 1 && Lo([sx()]) === '31:thu', `LO2b. việc lỗi cùng số: không đếm vào việc máy sẽ làm, đếm 1 việc lỗi, Thử lại (${J(m1)})`);
  const m2 = M([sx({ tien: 120000 })]); ok(m2.may === 2 && m2.loi === 0 && Lo([sx({ tien: 120000 })]) === '31:hoan', `LO2c. việc lỗi số khác: Chốt ngày hoàn lại + làm việc mới (2 việc máy), không phải việc anh làm (${J(m2)})`);
  const cB = C0({ V: { viec: [job()], bo: [], khop: [] }, boTich: new Set([khoaBoTich(D, 'x2:71')]) });
  const m3 = M([sx()], cB); ok(m3.may === 1 && m3.loi === 0 && Lo([sx()], cB) === '31:hoan', `LO2d. bỏ tích việc lỗi: Chốt ngày hoàn lại (${J(m3)})`);
  const T2 = viecNgayTt({ d: D, rows, ctx: cx, may: may([sx()]).may });
  ok(T2.tt.get('x2:71')?.tt === 'loi' && T2.tt.get('x2:71')?.cach === 'thu' && T2.cach.get('31') === 'thu', `LO2e. viecNgayTt ghi cách của việc lỗi (${J([...T2.tt.values()].map((y) => [y.tt, y.cach]))})`);
  eq(mayDem({ d: D, rows, ctx: cx, doc: null, nCu: 7 }), { so: false, may: 7, loi: 0 }, 'LO2f. chưa đọc sổ → số cũ (nCu), không đếm lỗi');
  eq(mayDem({ d: D, rows, ctx: cx, doc: { loi: 'mất mạng' }, nCu: 3 }), { so: false, may: 3, loi: 0 }, 'LO2g. đọc sổ lỗi → số cũ');
  ok(!loiNgay({ d: D, rows, ctx: cx, doc: null }).length && !loiNgay({ d: D, rows, ctx: cx, doc: { loi: 'x' } }).length && !loiNgay({ d: D, rows, ctx: cx, doc: may([sx({ trang: 'da_lam' })]) }).length, 'LO2h. không sổ / sổ lỗi / không việc lỗi → []');
  // LO3. ngày ĐÃ chốt: mọi việc lỗi xếp theo việc ngày đó nay còn muốn (không còn Chốt ngày để hoàn lại)
  eq([Lo([sx()], cx, true), Lo([sx({ tien: 120000 })], cx, true), Lo([sx()], cB, true), Lo([sx({ trang: 'loi_xoa' })], cx, true)], ['31:thu', '31:doi', '31:khong', '31:xem'],
    'LO3. ngày đã chốt: cùng số → thu · số khác → doi (Mở lại ngày) · bỏ tích → khong · hoàn lại lỗi mà lại cần → xem');
  // LO3b. như trang thật (rà soát lần 6 — F1): ctx.hoan có chính dòng hoàn lại lỗi (ctxNgay lấy sổ của ngày) → ô tích hoàn lại, việc không ở danh sách gửi máy;
  //       HRM còn phiếu → việc ở V.khop → 'da_co' (rà soát lần 7). Không bao giờ 'thu'
  //       Rà soát lần 8: giờ file đi qua ctx.fileAt (ctxNgay) — file trước lúc hoàn lại lỗi → 'xem' (cả ngày đã chốt, chưa chốt, tháng khoá dùng V0)
  { const XL = '2026-12-07 23:30:00', sLx = (o = {}) => sx({ trang: 'loi_xoa', xoa_luc: XL, ...o }), sL = sLx({ dong: dg });
    const cH = C0({ V: { viec: [job()], bo: [], khop: [] }, hoan: [sL], fileAt: '2026-12-08 09:00:00' }), cK = C0({ V: { viec: [], bo: [], khop: [job()] }, fileAt: '2026-12-08 09:00:00' });
    const cKc = C0({ V: { viec: [], bo: [], khop: [job()] }, fileAt: '2026-12-07 08:00:00' }), cK0 = C0({ V: { viec: [], bo: [], khop: [job()] } });
    const cV0 = C0({ V: { viec: [], bo: [{ ...job(), vi: 'Tháng 12/2026 đã Chốt tháng — máy không sửa' }], khop: [] }, V0: { viec: [], bo: [], khop: [job()] }, fileAt: '2026-12-08 09:00:00' });
    eq([Lo([sLx()], cH, true), Lo([sLx()], cK, true), Lo([sLx()], cK, false), Lo([sLx()], cKc, true), Lo([sLx()], cKc, false), Lo([sLx()], cK0, true), Lo([sLx()], cV0, true), Lo([sLx()], { ...cV0, fileAt: '' }, true)],
      ['31:xem', '31:da_co', '31:da_co', '31:xem', '31:xem', '31:xem', '31:da_co', '31:xem'],
      'LO3b. hoàn lại lỗi mà dòng còn cần: ctx.hoan có dòng sổ đó (HRM thiếu) → xem · HRM còn phiếu (V.khop) theo file sau lúc lỗi → da_co (ngày đã chốt và chưa chốt, tháng khoá theo V0) · file trước lúc lỗi / không có giờ file → xem'); }
  // LO3d (rà soát lần 8). gỡ một phần rồi lỗi, ngày đã chốt: HRM phạt lại đủ theo file SAU lúc lỗi → go_du (không đếm vào việc anh phải làm); file cũ → go_lai (đếm)
  { const sQd = sQ([{ ca: 'Sáng' }], { dong: dg, lam_luc: '2026-12-07 23:30:00' }), cq = (at) => C0({ V: { viec: [], bo: [{ ...boB, tien: 400000 }], khop: [] }, fileAt: at });
    const tt1 = { chot: true, trang: 'khop', may: { tong: 1, xong: 0, loi: 1 } }, dq = may([sQd]);
    eq([Lo([sQd], cq('2026-12-08 09:00:00'), true), Lo([sQd], cq('2026-12-07 08:00:00'), true), loiChot({ d: D, rows, ctx: cq('2026-12-08 09:00:00'), doc: dq, tt: tt1 }), loiChot({ d: D, rows, ctx: cq('2026-12-07 08:00:00'), doc: dq, tt: tt1 })],
      ['33:go_du', '33:go_lai', 0, 1], 'LO3d. ngày đã chốt, gỡ một phần rồi lỗi: file sau lúc lỗi phạt đủ → go_du, không đếm · file trước lúc lỗi → go_lai, đếm 1'); }
  // LO3c. tháng đã Chốt tháng (rà soát lần 6): V dồn mọi việc sang "bỏ qua" → xếp theo ctx.V0 (việc như tháng chưa khoá); không có V0 thì như cũ
  { const bo = [{ ...job(), vi: 'Tháng 12/2026 đã Chốt tháng — máy không sửa' }], cL = C0({ V: { viec: [], bo, khop: [] } }), cL0 = C0({ V: { viec: [], bo, khop: [] }, V0: { viec: [job()], bo: [], khop: [] } });
    eq([Lo([sx()], cL, true), Lo([sx()], cL0, true), Lo([sx()], cL0, false), Lo([sx({ tien: 120000 })], cL0, true)], ['31:khong', '31:thu', '31:thu', '31:doi'],
      'LO3c. tháng khoá: xếp việc lỗi theo V0 (cùng số → thu, số khác → doi) — trước: mọi việc "dòng không cần" (khong)'); }
  // LO4. ngày ĐÃ chốt: số việc lỗi anh phải làm (loiChot — dải ngày, Việc hôm nay, Cuối tháng): đếm theo sổ (LOI_CAN); chưa đọc / sổ lỗi / sổ cũ (số việc lỗi khác máy chủ) → null
  { const tt = (n) => ({ chot: true, trang: 'khop', may: { tong: 2, xong: 1, loi: n } }), dK = may([sx({ k: 'tru:9', loai: 'tru', nguon: 'tru' })]), dT = may([sx()]);
    eq([loiChot({ d: D, rows, ctx: cx, doc: dT, tt: { chot: false, may: { loi: 1 } } }), loiChot({ d: D, rows, ctx: cx, doc: dT, tt: tt(0) }), loiChot({ d: D, rows, ctx: cx, doc: null, tt: tt(1) }),
      loiChot({ d: D, rows, ctx: cx, doc: { loi: 'mất mạng' }, tt: tt(1) }), loiChot({ d: D, rows, ctx: cx, doc: dT, tt: tt(2) }), loiChot({ d: D, rows, ctx: cx, doc: dK, tt: tt(1) }), loiChot({ d: D, rows, ctx: cx, doc: dT, tt: tt(1) })],
      [null, 0, null, null, null, 0, 1], 'LO4a. loiChot: chưa chốt → null · máy chủ 0 lỗi → 0 · chưa đọc / sổ lỗi / sổ cũ → null · việc lỗi dòng không cần → 0 · việc còn cần → 1');
    const T = (loiCan, tt0) => trangNgay({ d: D, homNay: HOM, tt: tt0, rows: [], ctx: C0(), loiCan });
    const a = T(0, tt(1)), b = T(1, tt(1)), c = T(null, tt(1)), e = T(0, { chot: true, trang: 'dang_sua', may: { tong: 3, xong: 1, loi: 1 } }), f = T(0, { chot: true, trang: 'dang_sua', may: { tong: 2, xong: 1, loi: 1 } });
    ok(a.trang === 'khop' && a.vi === 'Khớp' && a.n.loi === 0 && a.n.loiCu === 1 && b.trang === 'da_chot' && /máy lỗi 1/.test(b.vi) && c.trang === 'da_chot' && /máy lỗi 1/.test(c.vi)
      && e.trang === 'da_chot' && e.vi === 'Đã chốt · máy đang sửa 1' && f.trang === 'da_chot' && /1 việc máy lỗi không phải làm lại/.test(f.vi),
      `LO4b. trangNgay ngày đã chốt: việc lỗi không phải làm (loiCan 0) → Khớp; còn việc phải làm / chưa đọc sổ → máy lỗi; còn việc chờ → máy đang sửa (${J([a.vi, b.vi, c.vi, e.vi, f.vi])})`);
    // LO4c (rà soát lần 7): ngày "đang sửa" không còn việc máy chờ, không lỗi phải làm → ghi "còn dòng chưa khớp HRM" (lần 6: mỗi "1 việc máy lỗi không phải làm lại" —
    //   che mất dòng còn lệch; trước nữa "máy đang sửa 0"); việc máy đã làm chờ file (tính là xong) cũng vậy
    const g = T(null, { chot: true, trang: 'dang_sua', may: { tong: 1, xong: 1, loi: 0 } }), h = T(0, { chot: true, trang: 'dang_sua', may: { tong: 0, xong: 0, loi: 0 } });
    eq([f.vi, g.vi, h.vi, f.n.dang, g.n.dang], ['Đã chốt · còn dòng chưa khớp HRM · 1 việc máy lỗi không phải làm lại', 'Đã chốt · còn dòng chưa khớp HRM', 'Đã chốt · còn dòng chưa khớp HRM', 0, 0],
      'LO4c. ngày đang sửa không còn việc máy chờ → "còn dòng chưa khớp HRM" (+ số việc lỗi không phải làm lại)'); }
  // LO5. mayDem.dong (rà soát lần 6 — chip đầu khối ca): số việc máy sẽ làm theo từng dòng (khoá dòng); chưa đọc sổ → không có
  { const m0 = M([]), m1b = M([sx({ trang: 'cho', som: true })]), mN = mayDem({ d: D, rows, ctx: cx, doc: null, nCu: 7 });
    ok(m0.dong instanceof Map && m0.dong.get(String(dg)) === 1 && m1b.dong instanceof Map && !m1b.dong.get(String(dg)) && mN.dong === undefined,
      `LO5. mayDem.dong: việc chờ Chốt ngày → 1 ở dòng đó · máy đã nhận sớm → 0 · chưa đọc sổ → không có (${J([...(m0.dong || [])])})`); } }

console.log(hong.length ? `HỎNG ${hong.length}/${n}:\n- ${hong.join('\n- ')}` : `ĐẠT ${n}/${n} ý`);
process.exit(hong.length ? 1 : 0);
