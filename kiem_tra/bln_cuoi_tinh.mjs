// Bài thử hàm thuần docs/js/bln_cuoi_tinh.js (Chốt lương theo ngày — Cuối tháng: bước 7 Kiểm tra lần cuối + dải bước 6 – 9, phần việc 11).
// Mã, tên, số tiền đều giả. Chạy: node kiem_tra/bln_cuoi_tinh.mjs
import './_dem_jsc.js';   // jsc không có console / process
import { boFile, buoc7, buocCuoi, chipKhoan, csNhieu, maHrm, ngayCuoi, oChu, oKhoan } from '../docs/js/bln_cuoi_tinh.js';
import { khoaTuSua } from '../docs/js/bln_ngay_tinh.js';
import { khoaDuyet } from '../docs/js/bang_luong_ngay_tinh.js';
import { apDungGhep } from '../docs/js/bln_cuoi.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const J = (x) => JSON.stringify(x);
const eq = (a, b, m) => ok(J(a) === J(b), `${m} — được ${J(a)}, mong ${J(b)}`);
const D1 = '2026-12-01', D2 = '2026-12-02';

// dòng như bangLuongNgay trả về (mặc định: ca Sáng LHP ngày 01/12, hai bên khớp)
const W0 = (o = {}) => ({ in: '06:45', out: '12:30', gio: 5.75, luong: 115000, muc: 20000, phat: 0, cong: 0, tru: 0, ...o });
const H0 = (o = {}) => ({ cs: 'LHP', ten: 'Ca Sáng', vao: '06:44', ra: '12:31', gio: 5.75, luong: 115000, phat: 0, pc: 0, cong: 0, tru: 0, tu: 0, qi: 0, qo: 0, tg: '06:45 - 12:30', ps: false, thuc: 115000, ...o });
const R = (o = {}) => ({ e: 901, code: '901', name: 'Nhân viên Một', d: D1, cs: 'LHP', ca: 'Sáng', kieu: 'lam', r: 501, nhan: [], hrmVi: '', lech: [], lechP: [], ghi: [], items: [], web: W0(), hrm: H0(), tt: 'khop', ...o });
const C0 = (d) => ({ duyet: new Set(), boTich: new Set(), V: { viec: [], bo: [], khop: [] }, d });
const BB = (rows) => { const ngay = {}; for (const r of rows) (ngay[r.d] ||= { d: r.d, rows: [] }).rows.push(r); return { coL: true, coTien: true, ngay }; };
const TT = (d, o = {}) => ({ d, chot: { luc: '2026-12-02 09:00:00', boi: 'Chủ', nguon: 'nut' }, trang: 'khop', do_n: 0, may: { tong: 0, cho: 0, xong: 0, loi: 0 }, dong_ls: [], ...o });
const P0 = { hrm: [{ employee_id: 903, code: '903', name: 'Nhân viên Ba', items: [] }], tm: [] };
const q = (b, cs) => b.quan.find((x) => x.cs === cs);
const co = (b, cs, t) => (q(b, cs)?.vi || []).includes(t);

// ---- tháng mẫu: mọi dòng ở ngày 01/12 (đã chốt), 4 quán khớp + Lela Box
const KH = { id: 41, e: 903, d: D1, cs: 'HS', cong: true, tien: 50000, ly_do: 'thưởng' };
const phieuKh = { tru: false, tien: 50000, ten: '', ghi: 'thưởng · M41', khop: 'khớp phiếu cộng nhập tay của web' };
const itKh = (trang) => [{ k: 'kt:41', loai: 'tay_c', cot: 'cong', tien: 50000, trang, tay: true, lyDo: 'thưởng' }];
const dong = ({ hsCoKh = true } = {}) => [
  R({ web: W0({ gio: 1000, luong: 20000000 }), hrm: H0({ gio: 1000, luong: 20000000 }) }),
  R({ e: 902, code: '902', name: 'Nhân viên Hai', r: 502, nhan: ['x2'], web: W0({ gio: 115.5, luong: 2310000, cong: 99000 }),
    hrm: H0({ gio: 115.5, luong: 2310000, cong: 99000, phieuDs: [{ tru: false, tien: 99000, ten: '', ghi: 'x2 5,75 giờ', khop: 'khớp cộng x2 của web' }] }),
    items: [{ k: 'x2:71', loai: 'x2', cot: 'cong', tien: 99000, trang: 'co' }] }),
  R({ e: 904, code: '904', name: 'Nhân viên Bốn', cs: 'ĐK', r: 504, hrm: H0({ cs: 'ĐK', phat: 30000, qo: 20000 }) }),   // HRM phạt 30.000 = quên check out 20.000 + đi muộn 10.000 (không so)
  hsCoKh ? R({ e: 903, code: '903', name: 'Nhân viên Ba', cs: 'HS', r: 503, web: W0({ cong: 50000 }), hrm: H0({ cs: 'HS', cong: 50000, phieuDs: [phieuKh] }), items: itKh('co') })
    : R({ e: 903, code: '903', name: 'Nhân viên Ba', cs: 'HS', r: 503, web: W0({ cong: 50000 }), hrm: H0({ cs: 'HS' }), items: itKh('chua'), lechP: ['HRM chưa có phiếu cộng 50.000đ (nhập tay)'], lechPK: ['kt:41'], tt: 'phieu' }),
  R({ e: 905, code: '905', name: 'Nhân viên Năm', cs: 'LL', r: 505, hrm: H0({ cs: 'LL', pc: 25000 }) }),   // phụ cấp ca HRM tự cộng: không so
  R({ e: 906, code: '906', name: 'Nhân viên Sáu', cs: 'LLB', r: 506, web: W0({ gio: 5 }), hrm: H0({ cs: 'LLB', gio: 3 }) }),   // Lela Box: chỉ xem giờ HRM
];
const goc = (o = {}) => ({ B: BB(dong(o.dong)), ctx: C0, ngayChot: new Set([D1]), tt: [TT(D1)], khoan: [KH], xong: new Set(['dkt:41']),
  so: [{ id: 9, k: 'kh:41', loai: 'cong', nguon: 'kh', emp: 903, ma: '903', ngay: D1, cs: 'HS', tien: 50000, trang: 'da_thay' }], P: P0, T: new Map([['kt:41', { tien: 50000, trang: 'co' }]]), ...o });

// ---- C1. 4 quán khớp → khopHet; ô giờ LHP "✓ 1.115,5"; khoản cộng tính một lần; phạt không gồm đi muộn; phụ cấp ca không vào cộng
const b1 = buoc7(goc());
ok(b1.khopHet === true, `C1a. 4 quán khớp → khopHet (${J(b1.quan.map((x) => [x.cs, x.ok, x.vi]))})`);
eq(oChu(q(b1, 'LHP').gio, 'gio'), ['✓ 1.115,5'], 'C1b. ô giờ LHP');
eq(oChu(q(b1, 'LHP').cong, 'phieu'), ['✓ 1 phiếu · 99.000'], 'C1c. phiếu cộng LHP (x2 đã có trên HRM)');
ok(J(q(b1, 'HS').cong) === J({ web: { n: 1, tien: 50000 }, hrm: { n: 1, tien: 50000 }, khop: true }), `C1d. khoản cộng đã lên HRM: một phiếu mỗi bên, không đếm hai lần (${J(q(b1, 'HS').cong)})`);
ok(J(q(b1, 'ĐK').phat) === J({ web: { n: 1, tien: 20000 }, hrm: { n: 1, tien: 20000 }, khop: true }), `C1e. phạt = tự phạt + quên chấm, không gồm đi muộn (${J(q(b1, 'ĐK').phat)})`);
eq(oChu(q(b1, 'LL').cong, 'phieu'), ['—'], 'C1f. phụ cấp ca HRM tự cộng không là phiếu cộng; không phiếu → "—"');

// ---- C2. khoản cộng chưa tích → quán lệch, chữ "chưa tích đẩy lên HRM (bước 6)"
const b2 = buoc7(goc({ B: BB(dong({ hsCoKh: false })), xong: new Set(), so: [], T: new Map([['kt:41', { tien: 50000, trang: 'chua' }]]) }));
ok(q(b2, 'HS').cong.khop === false && q(b2, 'HS').ok === false && b2.khopHet === false && q(b2, 'LHP').ok === true, `C2a. HS lệch, LHP vẫn khớp, khopHet false (${J(q(b2, 'HS'))})`);
ok(co(b2, 'HS', 'Phiếu cộng: thưởng (903 – Nhân viên Ba) chưa tích đẩy lên HRM (bước 6)'), `C2b. Vì sao (${J(q(b2, 'HS').vi)})`);
eq(oChu(q(b2, 'HS').cong, 'phieu'), ['web 1 phiếu · 50.000', 'HRM —'], 'C2c. ô lệch hai dòng web / HRM');

// ---- C3. khoản đã tích, việc máy đang chờ → "máy sẽ lập (bước 6)"
const b3 = buoc7(goc({ B: BB(dong({ hsCoKh: false })), so: [{ id: 9, k: 'kh:41', loai: 'cong', nguon: 'kh', emp: 903, ma: '903', ngay: D1, cs: 'HS', tien: 50000, trang: 'cho' }], T: new Map([['kt:41', { tien: 50000, trang: 'chua' }]]) }));
ok(co(b3, 'HS', 'Phiếu cộng: thưởng (903 – Nhân viên Ba) chưa có trên HRM — máy sẽ lập (bước 6)') && b3.khopHet === false, `C3. Vì sao (${J(q(b3, 'HS').vi)})`);

// ---- C4. Lela Box chỉ xem giờ HRM: không vào dòng Cộng, không làm khopHet false
{ const x = q(b1, 'LLB');
  ok(x && x.xem === true && x.gio.hrm === 3 && x.cong === null, `C4a. LLB chỉ có giờ HRM (${J(x)})`);
  ok(b1.cong.gio.hrm === 1132.75 && b1.cong.nguoi === 5 && b1.cong.ok === true, `C4b. dòng Cộng không tính Lela Box (${J(b1.cong)})`); }

// ---- C5. còn 1 ngày chưa chốt (có ca ở LHP) → "Còn 1 ngày chưa chốt"; số LHP chỉ tính ngày đã chốt
{ const B = BB([...dong(), R({ d: D2, r: 511 })]);
  const b = buoc7(goc({ B, tt: [TT(D1), { d: D2, chot: null, trang: null, do_n: 0, may: { tong: 0, cho: 0, xong: 0, loi: 0 }, dong_ls: [] }] }));
  ok(co(b, 'LHP', 'Còn 1 ngày chưa chốt') && q(b, 'LHP').ok === false && b.khopHet === false && q(b, 'LHP').gio.hrm === 1115.5 && !co(b, 'HS', 'Còn 1 ngày chưa chốt'), `C5. (${J(q(b, 'LHP'))})`); }

// ---- C6. dải bước 6 – 9 + dòng "Hằng ngày"
{ const viecCho = [{ id: 3, k: 'x2:71', loai: 'cong', nguon: 'x2', emp: 902, ma: '902', ngay: D1, cs: 'LHP', tien: 99000, trang: 'cho' }];
  const mau = (c) => Object.fromEntries(c.buoc.map((x) => [x.so, x.mau]));
  const a = buocCuoi({ tt: [TT(D1)], b7: b1, khoan: [KH], so: viecCho, thangChot: false });
  ok(mau(a)[6] === 'tim', `C6a. còn việc máy → bước 6 tím (${J(a.buoc)})`);
  const b = buocCuoi({ tt: [TT(D1)], b7: b2, khoan: [KH], so: [], thangChot: false });
  ok(mau(b)[7] === 'cam' && mau(b)[6] === 'tim', `C6b. còn chênh → bước 7 cam; khoản chưa lên HRM → bước 6 tím (${J(b.buoc)})`);
  const c = buocCuoi({ tt: [TT(D1)], b7: b2, khoan: [KH], so: viecCho, thangChot: true });
  ok(mau(c)[6] === 'xanh' && mau(c)[7] === 'xanh' && mau(c)[8] === 'xanh', `C6c. tháng đã chốt → bước 6 – 8 xanh (${J(c.buoc)})`);
  const d = buocCuoi({ tt: [TT(D1)], b7: b1, khoan: [KH], so: [], thangChot: false });
  ok(mau(d)[6] === 'xanh' && mau(d)[7] === 'xanh' && mau(d)[8] === 'xam' && mau(d)[9] === 'xam' && d.con === 0, `C6d. hết việc, chưa Chốt tháng (${J(d)})`);
  eq(d.dong, '✓ Hằng ngày (bước 1 – 5): 1 / 1 ngày đã chốt · 1 ngày khớp', 'C6e. dòng Hằng ngày');
  ok(b.con > 0 && a.con > 0, `C6f. còn việc thì con > 0 (${a.con} · ${b.con})`); }

// ---- C7. máy đang bù giờ ra (Thiếu check out) → giờ lệch, Vì sao đúng mẫu; việc lỗi → "máy lỗi khi bù giờ"
{ const r = R({ e: 907, code: '907', name: 'Nhân viên Bảy', r: 507, hrm: H0({ ra: '', gio: 0, luong: 0 }), lech: ['Thiếu check out → HRM đang tính 0 giờ, mất 115.000đ — bổ sung giờ ra trên HRM'], tt: 'lech' });
  const v = { k: 'gio:507:907', loai: 'gio', nguon: 'quen', e: 907, ma: '907', ten: 'Nhân viên Bảy', d: D1, ca: 'Sáng', cs: 'LHP', tien: 20000, gio: { ben: 'ra', gio: '12:30' } };
  const ctx = (d) => ({ ...C0(d), V: { viec: d === D1 ? [v] : [], bo: [], khop: [] } });
  const s = (trang) => [{ id: 5, k: v.k, loai: 'gio', nguon: 'quen', emp: 907, ma: '907', ngay: D1, cs: 'LHP', tien: 20000, trang }];
  const b = buoc7(goc({ B: BB([...dong(), r]), ctx, so: s('cho') }));
  ok(q(b, 'LHP').gio.khop === false && q(b, 'LHP').gio.web === 1121.25 && q(b, 'LHP').gio.hrm === 1115.5, `C7a. giờ LHP lệch (${J(q(b, 'LHP').gio)})`);
  ok(co(b, 'LHP', 'Giờ: 01/12 máy đang bù giờ ra 1 ca (Thiếu check out) · Mở ngày 01/12'), `C7b. Vì sao (${J(q(b, 'LHP').vi)})`);
  eq(oChu(q(b, 'LHP').gio, 'gio'), ['web 1.121,25', 'HRM 1.115,5'], 'C7c. ô giờ lệch');
  const bl = buoc7(goc({ B: BB([...dong(), r]), ctx, so: s('loi') }));
  ok(co(bl, 'LHP', 'Giờ: 01/12 máy lỗi khi bù giờ ra 1 ca (Thiếu check out) · Mở ngày 01/12'), `C7d. việc lỗi (${J(q(bl, 'LHP').vi)})`); }

// ---- C8. ngày HRM đổi sau chốt → Vì sao ở quán có dòng đổi, khopHet false
{ const b = buoc7(goc({ tt: [TT(D1, { trang: 'doi', do_n: 1, dong_ls: ['904||ĐK|Sáng|lam'] })] }));
  ok(co(b, 'ĐK', 'Ngày 01/12 HRM đổi sau chốt') && q(b, 'ĐK').ok === false && !co(b, 'LHP', 'Ngày 01/12 HRM đổi sau chốt') && b.khopHet === false, `C8. (${J(b.quan.map((x) => [x.cs, x.vi]))})`); }

// ---- C9. máy đang lập phiếu x2 → phiếu cộng web có thêm 1 phiếu, Vì sao "máy đang lập"
{ const r = R({ e: 908, code: '908', name: 'Nhân viên Tám', r: 508, nhan: ['x2'], web: W0({ cong: 99000 }), items: [{ k: 'x2:72', loai: 'x2', cot: 'cong', tien: 99000, trang: 'chua' }], lechP: ['HRM chưa có phiếu cộng 99.000đ (x2)'], lechPK: ['x2:72'], tt: 'phieu' });
  const v = { k: 'x2:72', loai: 'cong', nguon: 'x2', e: 908, ma: '908', ten: 'Nhân viên Tám', d: D1, ca: 'Sáng', cs: 'LHP', tien: 99000, gc: 'x2 5,75 giờ' };
  const ctx = (d) => ({ ...C0(d), V: { viec: d === D1 ? [v] : [], bo: [], khop: [] } });
  const b = buoc7(goc({ B: BB([...dong(), r]), ctx, so: [{ id: 6, k: 'x2:72', loai: 'cong', nguon: 'x2', emp: 908, ma: '908', ngay: D1, cs: 'LHP', tien: 99000, trang: 'cho' }] }));
  ok(J(q(b, 'LHP').cong) === J({ web: { n: 2, tien: 198000 }, hrm: { n: 1, tien: 99000 }, khop: false }), `C9a. (${J(q(b, 'LHP').cong)})`);
  ok(co(b, 'LHP', 'Phiếu cộng: 01/12 máy đang lập 1 phiếu · Mở ngày 01/12'), `C9b. Vì sao (${J(q(b, 'LHP').vi)})`); }

// ---- C10. anh chọn "Anh tự sửa trên HRM" (lệch giờ ≥ 2) mà HRM chưa sửa → giờ lệch, Vì sao "chờ anh tự sửa"
{ const k = khoaDuyet(909, D1, 509, 3, 6), chu = 'Giờ tính lương lệch 3 giờ: web 6 · HRM 3';
  const r = R({ e: 909, code: '909', name: 'Nhân viên Chín', r: 509, web: W0({ gio: 6, luong: 120000 }), hrm: H0({ gio: 3, luong: 60000 }), gio: { k, chu, duyet: false }, lech: [chu], tt: 'lech' });
  const ctx = (d) => ({ ...C0(d), duyet: new Set([khoaTuSua(r, 'gio')]) });
  const b = buoc7(goc({ B: BB([...dong(), r]), ctx }));
  ok(q(b, 'LHP').gio.web === 1121.5 && q(b, 'LHP').gio.hrm === 1118.5 && q(b, 'LHP').gio.khop === false, `C10a. (${J(q(b, 'LHP').gio)})`);
  ok(co(b, 'LHP', 'Giờ: 01/12 còn 1 ca chờ anh tự sửa trên HRM · Mở ngày 01/12'), `C10b. Vì sao (${J(q(b, 'LHP').vi)})`); }

// ---- C11. hai chỗ chờ anh tự sửa bù trừ nhau (giờ web = giờ HRM) → ô giờ vẫn chưa khớp, vì còn việc chờ
{ const k = khoaDuyet(909, D1, 509, 3, 6), chu = 'Giờ tính lương lệch 3 giờ: web 6 · HRM 3';
  const a = R({ e: 909, code: '909', name: 'Nhân viên Chín', r: 509, web: W0({ gio: 6, luong: 120000 }), hrm: H0({ gio: 3, luong: 60000 }), gio: { k, chu, duyet: false }, lech: [chu], tt: 'lech' });
  const b = R({ e: 910, code: '910', name: 'Nhân viên Mười', kieu: 'hrm', r: undefined, web: null, hrm: H0({ gio: 3, luong: 60000 }), bu: true, lech: ['HRM có công, web không ghi đi làm — kiểm tra'], tt: 'lech' });
  const ctx = (d) => ({ ...C0(d), duyet: new Set([khoaTuSua(a, 'gio'), khoaTuSua(b, 'khongca')]) });
  const x = buoc7(goc({ B: BB([...dong(), a, b]), ctx }));
  ok(q(x, 'LHP').gio.web === q(x, 'LHP').gio.hrm && q(x, 'LHP').gio.khop === false && x.khopHet === false, `C11a. số bằng nhau mà còn việc chờ → chưa khớp (${J(q(x, 'LHP').gio)})`);
  ok(co(x, 'LHP', 'Giờ: 01/12 còn 2 ca chờ anh tự sửa trên HRM · Mở ngày 01/12'), `C11b. Vì sao đếm theo ca (${J(q(x, 'LHP').vi)})`); }

// ================= phần việc 12 — thẻ Cuối tháng (giao diện): trạng thái từng khoản ở bước 6, file dự phòng, khung thêm khoản =================
const SO = (trang, o = {}) => [{ id: 9, k: 'kh:41', loai: 'cong', nguon: 'kh', emp: 903, ma: '903', ngay: D1, cs: 'HS', tien: 50000, trang, ...o }];
const khOf = (o) => buoc7(goc(o)).kh[0];
const chua = { B: BB(dong({ hsCoKh: false })), T: new Map([['kt:41', { tien: 50000, trang: 'chua' }]]) };

// ---- C12. khoản máy đã lập, HRM đã có → ô tích khoá, "✓ đã có trên HRM · máy lập DD/MM"; tay lập (không có việc máy) → "✓ đã có trên HRM"
{ const k = khOf({ so: SO('da_thay', { lam_luc: '2026-12-03 08:40:00' }) });
  eq(oKhoan(k), { tich: true, khoa: true, tren: true, chu: '✓ đã có trên HRM · máy lập 03/12', mau: 'xanh', lai: false }, 'C12a. đã lên HRM do máy lập');
  eq(oKhoan(khOf({ so: [] })), { tich: true, khoa: true, tren: true, chu: '✓ đã có trên HRM', mau: 'xanh', lai: false }, 'C12b. đã có trên HRM, không có việc máy (anh tự lập)'); }

// ---- C13. các trạng thái còn lại của một khoản
{ eq(oKhoan(khOf({ ...chua, so: SO('cho') })), { tich: true, khoa: false, tren: false, chu: 'máy sẽ lập ở lượt kế tiếp', mau: 'tim', lai: false }, 'C13a. việc máy đang chờ');
  eq(oKhoan(khOf({ ...chua, so: SO('loi', { loi: 'Không thấy nhân viên trên HRM' }) })), { tich: true, khoa: false, tren: false, chu: 'Máy lỗi khi lập: Không thấy nhân viên trên HRM', mau: 'do', lai: true }, 'C13b. việc máy lỗi → dòng đỏ + Thử lại');
  eq(oKhoan(khOf({ ...chua, so: [], xong: new Set() })), { tich: false, khoa: false, tren: false, chu: 'chưa tích — chỉ nằm trên web', mau: 'xam', lai: false }, 'C13c. chưa tích');
  eq(oKhoan(khOf({ ...chua, so: [], xong: new Set(['dkt:41']) })), { tich: false, khoa: false, tren: false, chu: 'chưa tích — chỉ nằm trên web', mau: 'xam', lai: false }, 'C13d. dấu tích cũ không có việc máy: máy sẽ không lập → hiện như chưa tích');
  const kl = khOf({ ...chua, so: SO('da_lam', { lam_luc: '2026-12-03 08:40:00' }) });
  ok(kl.trang === 'lap', `C13e. máy đã lập, file HRM chưa thấy → trạng thái 'lap' (${J(kl)})`);
  eq(oKhoan(kl), { tich: true, khoa: true, tren: true, chu: '✓ đã có trên HRM · máy lập 03/12', mau: 'xanh', lai: false }, 'C13f. máy đã lập → đã có trên HRM, khoá');
  const bl = buoc7(goc({ ...chua, so: SO('da_lam', { lam_luc: '2026-12-03 08:40:00' }) }));
  ok(co(bl, 'HS', 'Phiếu cộng: thưởng (903 – Nhân viên Ba) — máy đã lập 03/12, chờ file HRM mới (bước 6)') && bl.khopHet === false, `C13g. bước 7 vẫn chờ file HRM mới (${J(q(bl, 'HS').vi)})`);
  const cl = buocCuoi({ tt: [TT(D1)], b7: bl, khoan: [KH], so: SO('da_lam'), thangChot: false }), mau = Object.fromEntries(cl.buoc.map((x) => [x.so, x.mau]));
  ok(mau[6] === 'xanh' && mau[7] === 'cam', `C13h. khoản máy đã lập: bước 6 xanh, bước 7 cam tới khi file HRM mới thấy (${J(cl.buoc)})`);
  eq(oKhoan(khOf({ ...chua, so: SO('da_thay', { lam_luc: '2026-12-03 08:40:00' }) })), { tich: true, khoa: true, tren: true, chu: 'Không còn trên HRM — máy đã lập 03/12, file HRM mới không thấy; anh xem lại trên HRM', mau: 'do', lai: false }, 'C13i. máy đã lập mà file HRM mới không còn');
  eq(oKhoan(khOf({ P: { hrm: [], tm: [{ employee_id: 903, code: '903', name: 'Nhân viên Ba', items: [] }] } })), { tich: false, khoa: true, tren: false, chu: 'trả ngoài — không lên HRM', mau: 'xam', lai: false, khongO: true }, 'C13j. người trả ngoài: không có ô tích');
  eq(oKhoan(khOf({ so: SO('cho'), T: new Map([['kt:41', { tien: 50000, trang: 'thieu', vi: 'không có mã 903 trong file HRM' }]]) })), { tich: true, khoa: false, tren: false, chu: 'không có mã 903 trong file HRM', mau: 'do', lai: false }, 'C13k. web chưa tính được (không có mã trên HRM)');
  // C13l (rà soát 31/12 lần 7): lượt máy 15 phút lập phiếu, lưu file mới lên web rồi đánh "đã thấy" (da_thay) — trang còn file cũ hơn lúc máy thấy → máy đã lập, chờ file mới
  //   (trước: "Không còn trên HRM…" đỏ + bước 6 đếm "1 khoản chưa lên HRM" — báo động giả); file trang đang so mới hơn lúc máy thấy mà không có phiếu → vẫn báo đỏ
  { const th = SO('da_thay', { lam_luc: '2026-12-03 08:40:00', thay_luc: '2026-12-03 08:41:00' }), K = (fileAt) => buoc7({ ...goc({ ...chua, so: th }), fileAt }).kh[0];
    const a = K('2026-12-03 08:00:00'), b = K('2026-12-03 09:00:00'), c = K(''), d = buoc7({ ...goc({ ...chua, so: SO('da_thay', { lam_luc: '2026-12-03 08:40:00' }) }), fileAt: '2026-12-03 08:00:00' }).kh[0];
    eq([a.trang, oKhoan(a).chu, b.trang, c.trang, d.trang], ['lap', '✓ đã có trên HRM · máy lập 03/12', 'mat', 'mat', 'mat'],
      'C13l. máy đã thấy phiếu mà file trang đang so cũ hơn lúc máy thấy → "đã có trên HRM" (không báo mất); file mới hơn / không biết giờ → như cũ');
    const cl = buocCuoi({ tt: [TT(D1)], b7: buoc7({ ...goc({ ...chua, so: th }), fileAt: '2026-12-03 08:00:00' }), khoan: [KH], so: th, thangChot: false });
    ok(!/chưa lên HRM/.test(cl.buoc.find((x) => x.so === 6).chu), `C13m. bước 6 không đếm khoản đó là "chưa lên HRM" (${cl.buoc.find((x) => x.so === 6).chu})`); } }

// ---- C14. file dự phòng bỏ mọi phiếu máy đang lập / đã lập / lỗi (R10, mở rộng cho việc theo ngày); việc đã huỷ, đã hoàn lại thì không bỏ
{ const so = [['x2:71', 'cho'], ['tru:72', 'loi'], ['lich:73', 'da_lam'], ['bu:74', 'cho_xoa'], ['tc:905:20261201:505', 'da_thay'], ['kh:41', 'cho'], ['kh:42', 'huy'], ['x2:75', 'da_hoan'], ['gio:507:907', 'cho'], ['go:76', 'cho'], ['kh:43', 'loi_xoa']]
    .map(([k, trang], i) => ({ id: i + 1, k, trang }));
  eq([...boFile(so)].sort(), ['kt:41', 'kt:43', 'phat:73', 'tc:905:20261201:505', 'tru:72', 'tru:74', 'x2:71'], 'C14. khoá phiếu bỏ khỏi file dự phòng'); }

// ---- C15. chip trên bảng khoản
{ eq(chipKhoan([{ cong: true, tien: 50000 }, { cong: false, tien: 30000 }, { cong: true, tien: 20000 }]), '3 khoản · cộng 70.000 · trừ 30.000', 'C15a. chip');
  eq(chipKhoan([]), '0 khoản · cộng 0 · trừ 0', 'C15b. chưa có khoản'); }

// ---- C16. khung thêm khoản: quán người đó chấm công HRM nhiều nhất trong tháng; ngày mặc định = ngày cuối tháng; mã HRM của việc máy
{ const B = BB([R({ e: 903, cs: 'HS', hrm: H0({ cs: 'HS' }) }), R({ e: 903, d: D2, cs: 'HS', r: 512, hrm: H0({ cs: 'HS' }) }), R({ e: 903, ca: 'Chiều', cs: 'LHP', r: 513, hrm: H0({ cs: 'LHP' }) }),
    R({ e: 903, ca: 'Tối', cs: 'ĐK', r: 514, kieu: 'nghi', hrm: null }), R({ e: 911, cs: 'LL', hrm: H0({ cs: 'LL', vao: '', ra: '', gio: 0 }) })]);
  ok(csNhieu(B, 903) === 'HS' && csNhieu(B, 911) === null && csNhieu(B, 999) === null, `C16a. quán chấm công HRM nhiều nhất (${csNhieu(B, 903)} · ${csNhieu(B, 911)} · ${csNhieu(B, 999)})`);
  ok(ngayCuoi('2026-12') === '2026-12-31' && ngayCuoi('2027-02') === '2027-02-28' && ngayCuoi('2028-02') === '2028-02-29', `C16b. ngày cuối tháng (${ngayCuoi('2026-12')} · ${ngayCuoi('2027-02')} · ${ngayCuoi('2028-02')})`);
  eq(maHrm('903', 'Nhân viên Ba', { nv: { 903: { ma: '00903', ten: 'NV BA HRM' } } }), { ma: '00903', ten: 'NV BA HRM' }, 'C16c. mã HRM lấy từ file HRM');
  eq(maHrm('0903', 'Nhân viên Ba', null), { ma: '0903', ten: 'Nhân viên Ba' }, 'C16d. chưa có file HRM: dùng mã web'); }

// ---- C17. 19/12 (thử số thật): ghép mã thử việc đổi luôn mã trong danh sách nghỉ / làm thay (covers) — bảng ngày gom dòng nghỉ theo mã ở chữ người nghỉ
{ const W = [{ e: 901, code: 'TV91' }], D = { rows: [{ employee_id: 901, code: 'TV91' }, { employee_id: 5, code: '005' }],
    covers: [{ id: 1, absent_id: 901, absent: 'TV91 – Người thử', helper_id: 5, helper: '005 – Người khác' }, { id: 2, absent_id: 5, absent: '005 – Người khác', helper_id: 901, helper: 'TV91 – Người thử' },
      { id: 3, absent_id: null, absent: null, helper_id: 901, helper: 'TV91 – Người thử' }] };
  apDungGhep(W, D, [{ e: 901, ma: '991' }]);
  eq([W[0].code, D.rows[0].code, D.rows[1].code], ['991', '991', '005'], 'C17a. ca web và danh sách người đổi sang mã HRM (như trước)');
  eq(D.covers.map((c) => [c.absent, c.helper]), [['991 – Người thử', '005 – Người khác'], ['005 – Người khác', '991 – Người thử'], [null, '991 – Người thử']], 'C17b. người nghỉ / người làm thay đã ghép → mã HRM, người khác giữ nguyên');
  eq([D.covers[0].absentWeb, D.covers[1].helperWeb, D.covers[1].absentWeb], ['TV91 – Người thử', 'TV91 – Người thử', undefined], 'C17c. giữ chữ cũ (mã TV) để tra lại'); }

// ---- C8 (rà soát 31/12 lần 5). ngày đã chốt còn việc máy LỖI: máy chủ vẫn ghi "khớp" khi không còn việc chờ → không đếm ngày khớp, ghi "máy lỗi dd/mm";
//      "máy đang sửa" chỉ còn ngày có việc chờ (trước: ngày toàn việc lỗi hiện "khớp", hoặc "máy đang sửa" mãi)
{ const tL = (d, trang, may) => TT(d, { trang, may: { tong: 0, cho: 0, xong: 0, loi: 0, ...may } });
  const a = buocCuoi({ tt: [tL(D1, 'khop', { tong: 2, xong: 1, loi: 1 })], b7: b1, khoan: [], so: [], thangChot: false });
  eq(a.dong, '✓ Hằng ngày (bước 1 – 5): 1 / 1 ngày đã chốt · 0 ngày khớp · máy lỗi 01/12', 'C8a. "khớp" mà còn việc lỗi → không khớp, ghi máy lỗi');
  const b = buocCuoi({ tt: [tL(D1, 'dang_sua', { tong: 3, cho: 1, xong: 1, loi: 1 })], b7: b1, khoan: [], so: [], thangChot: false });
  eq(b.dong, '✓ Hằng ngày (bước 1 – 5): 1 / 1 ngày đã chốt · 0 ngày khớp · máy đang sửa 01/12 · máy lỗi 01/12', 'C8b. còn việc chờ + việc lỗi → cả hai');
  const c = buocCuoi({ tt: [tL(D1, 'dang_sua', { tong: 1, loi: 1 })], b7: b1, khoan: [], so: [], thangChot: false });
  eq(c.dong, '✓ Hằng ngày (bước 1 – 5): 1 / 1 ngày đã chốt · 0 ngày khớp · máy lỗi 01/12', 'C8c. chỉ còn việc lỗi → không ghi "máy đang sửa"');
  const d = buocCuoi({ tt: [tL(D1, 'doi', { tong: 1, loi: 1 })], b7: b1, khoan: [], so: [], thangChot: false });
  ok(/HRM đổi sau chốt 01\/12/.test(d.dong) && !/máy lỗi/.test(d.dong), `C8d. ngày HRM đổi sau chốt: ghi đổi, không ghi thêm máy lỗi (${d.dong})`);
  // rà soát lần 6: loi = số việc lỗi ANH PHẢI LÀM của ngày (trang theo sổ máy — loiChot); việc lỗi không phải làm gì không giữ ngày ở "máy lỗi" mãi. Ngày không có trong loi → số máy chủ
  const L = (n) => new Map([[D1, n]]);
  const e = buocCuoi({ tt: [tL(D1, 'khop', { tong: 2, xong: 1, loi: 1 })], b7: b1, khoan: [], so: [], thangChot: false, loi: L(0) });
  eq(e.dong, '✓ Hằng ngày (bước 1 – 5): 1 / 1 ngày đã chốt · 1 ngày khớp', 'C8e. việc lỗi không phải làm (loi 0) → ngày khớp, không ghi máy lỗi');
  const f = buocCuoi({ tt: [tL(D1, 'khop', { tong: 2, xong: 1, loi: 1 })], b7: b1, khoan: [], so: [], thangChot: false, loi: L(1) });
  const g = buocCuoi({ tt: [tL(D1, 'khop', { tong: 2, xong: 1, loi: 1 })], b7: b1, khoan: [], so: [], thangChot: false, loi: new Map([['2026-12-09', 0]]) });
  ok(f.dong === a.dong && g.dong === a.dong, `C8f. còn việc anh phải làm (loi 1) / ngày không có trong loi (chưa đọc sổ) → máy lỗi như số máy chủ (${f.dong} | ${g.dong})`);
  const h = buocCuoi({ tt: [tL(D1, 'dang_sua', { tong: 3, cho: 1, xong: 1, loi: 1 })], b7: b1, khoan: [], so: [], thangChot: false, loi: L(0) });
  eq(h.dong, '✓ Hằng ngày (bước 1 – 5): 1 / 1 ngày đã chốt · 0 ngày khớp · máy đang sửa 01/12', 'C8g. còn việc chờ + việc lỗi không phải làm → chỉ máy đang sửa (việc chờ vẫn trừ mọi việc lỗi)');
  // rà soát lần 7: ngày "đang sửa" không còn việc máy chờ, chỉ còn việc lỗi KHÔNG phải làm (dòng chờ anh sửa trên HRM / HRM khác số lúc chốt) → lần 6 mất khỏi dòng Hằng ngày
  const i = buocCuoi({ tt: [tL(D1, 'dang_sua', { tong: 1, loi: 1 })], b7: b1, khoan: [], so: [], thangChot: false, loi: L(0) });
  eq([i.dong, i.ngayCon], ['✓ Hằng ngày (bước 1 – 5): 1 / 1 ngày đã chốt · 0 ngày khớp · còn dòng chưa khớp HRM 01/12', 1], 'C8h. đang sửa + chỉ việc lỗi không phải làm → "còn dòng chưa khớp HRM 01/12" (không mất ngày)');
  const j = buocCuoi({ tt: [tL(D1, 'dang_sua', { tong: 1, xong: 1 })], b7: b1, khoan: [], so: [], thangChot: false });
  eq([j.dong, j.con], ['✓ Hằng ngày (bước 1 – 5): 1 / 1 ngày đã chốt · 0 ngày khớp · còn dòng chưa khớp HRM 01/12', 1], 'C8i. đang sửa, máy không còn việc chờ → "còn dòng chưa khớp HRM" (không "máy đang sửa"), đếm một việc');
  eq([a.ngayCon, e.ngayCon, buocCuoi({ tt: [tL(D1, 'khop', {})], b7: b1, khoan: [], so: [], thangChot: false }).ngayCon, buocCuoi({ tt: [tL(D1, 'doi', {})], b7: b1, khoan: [], so: [], thangChot: true }).ngayCon],
    [1, 0, 0, 0], 'C8j. ngayCon: ngày đã chốt còn chưa xong (hộp Chốt tháng liệt kê dòng Hằng ngày dù đã chốt hết) · khớp → 0 · tháng đã chốt → 0'); }

// ---- C8k (rà soát lần 7). bước 6 "máy còn N việc" chỉ đếm việc máy còn làm; việc lỗi của ngày đã chốt chỉ đếm việc anh phải làm (Map loi) — trước đếm mọi dòng lỗi
//      của sổ: việc lỗi không phải làm (anh đã sửa tay trên HRM) không bao giờ đổi trạng thái → "Cuối tháng còn 1 việc" mãi
{ const tL = (d, trang, may) => TT(d, { trang, may: { tong: 0, cho: 0, xong: 0, loi: 0, ...may } }), L = (n) => new Map([[D1, n]]), m6 = (b) => b.buoc.find((x) => x.so === 6);
  const sL = [{ id: 40, k: 'gio:7', loai: 'gio', nguon: 'gio', emp: 901, ma: '901', ngay: D1, cs: 'LHP', trang: 'loi', loi: 'Không lưu được' }];
  const a = buocCuoi({ tt: [tL(D1, 'khop', { tong: 1, loi: 1 })], b7: b1, khoan: [], so: sL, thangChot: false, loi: L(0) });
  eq([a.con, m6(a).mau, m6(a).chu], [0, 'xanh', 'Khoản ngoài ca đã lên HRM đủ'], 'C8k. việc lỗi không phải làm (anh đã sửa tay) → không còn việc, bước 6 xanh');
  const b = buocCuoi({ tt: [tL(D1, 'khop', { tong: 1, loi: 1 })], b7: b1, khoan: [], so: sL, thangChot: false, loi: L(1) });
  eq([b.con, m6(b).mau, m6(b).chu], [1, 'tim', '1 việc máy lỗi anh phải làm'], 'C8l. việc lỗi anh phải làm → còn 1 việc, bước 6 tím "1 việc máy lỗi anh phải làm"');
  const c = buocCuoi({ tt: [tL(D1, 'khop', { tong: 1, loi: 1 })], b7: b1, khoan: [], so: sL, thangChot: false });
  eq([c.con, m6(c).chu], [1, '1 việc máy lỗi anh phải làm'], 'C8m. chưa đọc sổ (không có Map) → theo số máy chủ');
  const sC = [{ ...sL[0], id: 41, trang: 'da_lam' }], d = buocCuoi({ tt: [tL(D1, 'dang_sua', { tong: 1, xong: 1 })], b7: b1, khoan: [], so: sC, thangChot: false });
  eq([d.con, m6(d).chu, /còn dòng chưa khớp HRM 01\/12/.test(d.dong)], [1, 'máy còn 1 việc', true], 'C8n. việc máy đã làm chờ file: đếm một lần ở "máy còn" (ngày chưa khớp không đếm thêm)'); }

console.log(hong.length ? `HỎNG ${hong.length}/${n} ý:\n  - ${hong.join('\n  - ')}` : `ĐẠT ${n}/${n} ý`);
process.exit(hong.length ? 1 : 0);
