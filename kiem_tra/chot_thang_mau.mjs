// node kiem_tra/chot_thang_mau.mjs — Chốt tháng xếp theo màu (thiết kế 07/12/2026): việc đỏ / vàng / xanh, dòng Còn thiếu không trùng, màu từng khung
import { xepMau, missHien, MISS_VIEC, mauKhung, conTk, ckChiSo0, lechThangTruoc } from '../docs/js/chot_thang_tinh.js';
let ok = 0, bad = 0; const dat = (t, c, x) => { if (c) ok++; else { bad++; console.log('  HỎNG', t, JSON.stringify(x)); } };

// --- xepMau ---
const v = (k, o) => ({ k, n: 0, ok: false, chan: false, cls: 'nhac', ...o });
const DS = { nhom: [{ g: 'tien', items: [
  v('trung', { n: 2, cls: 'nhac' }), v('ca', { n: 3, chan: true, cls: 'todo' }), v('phieu', { ok: true, chan: true, cls: 'ok' }),
] }, { g: 'khac', items: [v('kho_ok', { n: 1, cls: 'cho' }), v('muc_thang', { ok: true, cls: 'ok' })] }] };
const X = xepMau(DS);
dat('1 đỏ: việc chặn lên trước việc nhắc', X.do.map((x) => x.k).join() === 'ca,trung', X.do.map((x) => x.k));
dat('1 vàng = việc chờ kế toán / Chủ', X.vang.map((x) => x.k).join() === 'kho_ok', X.vang);
dat('1 xanh = việc đã xong', X.xanh.map((x) => x.k).join() === 'phieu,muc_thang', X.xanh);
dat('1 chanTien = số việc chặn chưa xong', X.chanTien === 1, X.chanTien);
dat('1 không có DS: rỗng, không vỡ', xepMau(null).do.length === 0 && xepMau({}).xanh.length === 0);

// --- missHien ---
const DS2 = { nhom: [{ items: [v('no_khach', { n: 1, chan: true, cls: 'todo' }), v('ca', { ok: true, cls: 'ok' })] }] };
const h = missHien({ DS: DS2, hienDS: true });
dat('2 nợ khách còn đỏ trong danh sách → dòng Còn thiếu ẩn', h('no_khach') === false);
dat('2 việc đã xong mà máy chủ vẫn chặn Chốt tháng → dòng Còn thiếu hiện', h('ca_left') === true);
dat('2 Quỹ ngoài chưa chia (không có việc tương ứng) luôn hiện', h('ext') === true && MISS_VIEC.ext === null);
dat('2 việc không có trong danh sách → hiện', h('rut_cho') === true);
const h2 = missHien({ DS: DS2, hienDS: false });
dat('2 danh sách đang gập (đã Chốt tiền) → mọi dòng hiện', Object.keys(MISS_VIEC).every((k) => h2(k)));

// --- mauKhung ---
const sl = (status = 'da_nhan') => ({ slips: [{ id: 1, amount: 100, status }] });
const base = { RT: { ready: true, tm: sl(), ck: sl() }, TC: null, conKhach: { n: 0, tong: 0 }, HM: { chi: [] }, khoXong: true, conThieu: [], TN: { rows: [] }, KT: { can: [] } };
const mk = (o) => mauKhung({ ...base, ...o });
dat('3 tháng chưa hết → rút xám', mk({ RT: { ready: false } }).rut.mau === 'xam');
const thieuCk = mk({ RT: { ready: true, tm: sl(), ck: {} } }).rut;
dat('3 thiếu phiếu tài khoản → rút đỏ, chữ có "tài khoản"', thieuCk.mau === 'do' && /tài khoản/.test(thieuCk.chu), thieuCk);
dat('3 phiếu chờ Chủ nhận → rút vàng', mk({ RT: { ready: true, tm: sl('cho'), ck: sl() } }).rut.mau === 'vang');
dat('3 đã Chốt tiền → rút xanh', mk({ TC: { by: 'x' }, RT: { ready: true, tm: {}, ck: {} } }).rut.mau === 'xanh');
dat('3 đủ phiếu, đã nhận → rút xanh', mk({}).rut.mau === 'xanh');
const kn = mk({ conKhach: { n: 2, tong: 350000 } }).kn;
dat('3 còn nợ khách → đỏ, chữ có số khoản và tiền', kn.mau === 'do' && /2 khoản/.test(kn.chu) && /350\.000/.test(kn.chu), kn);
dat('3 hết nợ khách → xanh', mk({}).kn.mau === 'xanh');
dat('3 có dòng chưa phân nhóm → chi đỏ', mk({ HM: { chi: [{ todo: true }] } }).chi.mau === 'do');
dat('3 có dòng trả NCC → chi đỏ', mk({ HM: { chi: [{ traNcc: true }] } }).chi.mau === 'do');
dat('3 thiếu mục hằng tháng → chi đỏ, chữ có tên mục', mk({ conThieu: ['Internet'] }).chi.mau === 'do' && /Internet/.test(mk({ conThieu: ['Internet'] }).chi.chu));
dat('3 chỉ còn kho chưa xác nhận → chi vàng', mk({ HM: { chi: [{ kho: true }] }, khoXong: false }).chi.mau === 'vang');
dat('3 bảng chi ổn → xanh', mk({ HM: { chi: [{ kho: true }] } }).chi.mau === 'xanh');
const tn = mk({ TN: { rows: [{ cas: [{ done: false }, { done: true }] }, { cas: [{ done: false }] }, { cas: [{ done: true }] }] } }).thu;
dat('3 hai ngày có ca chưa Hoàn thành → thu đỏ, chữ "2 ngày"', tn.mau === 'do' && /2 ngày/.test(tn.chu), tn);
dat('3 không ca nào dở → thu xanh', mk({}).thu.mau === 'xanh');
dat('3 khoản chờ chọn mục → không tính đỏ', mk({ KT: { can: [1] } }).khong.mau === 'do');
dat('3 không còn khoản chờ → không tính xanh', mk({}).khong.mau === 'xanh');
dat('3 nợ nội bộ xám, luân chuyển xanh', mk({}).nb.mau === 'xam' && mk({}).lc.mau === 'xanh');
dat('3 thiếu dữ liệu: không vỡ', !!mauKhung({}).rut);

// 08/12: rút tiền tài khoản muộn — làm ở ca; Chốt tháng chỉ nhận 0
const r4 = (bank, ...a) => ({ bank_real: bank, ck: { slips: a.map((x, i) => ({ id: i + 1, amount: x })) } });
dat('4 còn trong TK = ngân hàng − phiếu rút', conTk(r4(28574000, 23340000)) === 5234000);
dat('4 chưa có số dư ngân hàng → null', conTk(r4(null, 1)) === null && conTk(null) === null && conTk({}) === null);
dat('4 rút đủ → 0', conTk(r4(100, 60, 40)) === 0);
dat('4 sau cuối tháng: ô TK chỉ nhận 0', ckChiSo0({ ready: true }) === true);
dat('4 chưa hết tháng: không khoá', ckChiSo0({ ready: false }) === false && ckChiSo0(null) === false);
dat('4 lệch đúng bằng tiền tháng trước còn trong TK', lechThangTruoc({ lech: -5234000 }, 5234000) === true);
dat('4 lệch khác số / sổ thừa / không còn tiền → không', !lechThangTruoc({ lech: -5000 }, 5234000) && !lechThangTruoc({ lech: 5234000 }, 5234000) && !lechThangTruoc({ lech: 0 }, 0) && !lechThangTruoc({ lech: -1 }, null));

console.log(`chot_thang_mau: ĐẠT ${ok} · HỎNG ${bad}`);
process.exit(bad ? 1 : 0);
