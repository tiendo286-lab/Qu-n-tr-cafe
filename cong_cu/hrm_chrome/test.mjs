// node cong_cu/hrm_chrome/test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kyThang, thangTuDong, thangTruoc, vnClock, denGio, trangDieuKhien, lenhHopLe, webView, base64, khopMa, thuCot, canTaiLai, denLuotMay,
  maGhiChu, chuaGui, hopLeDu, cungHang, chonNhanVien, gioThongBao, chonThongBao, buocMay, oQuen, tuanNhan, caKhop, tachHang, fileCanDon, DON_SAU_MS } from './core.mjs';

assert.deepEqual(kyThang('2026-11'), { nhan: 'Tháng 11 năm 2026', ky: '01/11/2026 - 30/11/2026' });
assert.deepEqual(kyThang('2026-12'), { nhan: 'Tháng 12 năm 2026', ky: '01/12/2026 - 31/12/2026' });
assert.deepEqual(kyThang('2027-02'), { nhan: 'Tháng 02 năm 2027', ky: '01/02/2027 - 28/02/2027' });
assert.deepEqual(kyThang('2028-02').ky, '01/02/2028 - 29/02/2028');
assert.throws(() => kyThang('2026-13'));
assert.equal(thangTruoc('2027-01'), '2026-12');
assert.deepEqual(thangTuDong('2026-12-05'), ['2026-11', '2026-12']);
assert.deepEqual(thangTuDong('2026-12-06'), ['2026-12']);
assert.deepEqual(thangTuDong('2027-01-01'), ['2026-12', '2027-01']);
// 01:30 UTC = 08:30 giờ VN
const t0830 = Date.UTC(2026, 11, 15, 1, 30), t0829 = Date.UTC(2026, 11, 15, 1, 29);
assert.deepEqual(vnClock(t0830), { day: '2026-12-15', minutes: 510 });
assert.equal(vnClock(Date.UTC(2026, 11, 15, 17, 30)).day, '2026-12-16');
assert.equal(denGio({ enabled: true }, t0830), true);
assert.equal(denGio({ enabled: true }, t0829), false);
assert.equal(denGio({ enabled: false }, t0830), false);
assert.equal(denGio({ enabled: true, okDay: '2026-12-15' }, t0830), false);
assert.equal(denGio({ enabled: true, autoDay: '2026-12-15', autoAt: t0830 }, t0830 + 59 * 60000), false);   // lỗi lúc 08:30 → chưa tới 1 giờ
assert.equal(denGio({ enabled: true, autoDay: '2026-12-15', autoAt: t0830 }, t0830 + 60 * 60000), true);
assert.equal(denGio({ enabled: true, autoDay: '2026-12-14', autoAt: t0830 - 3600000 * 23 }, t0830), true);
const W = 'https://tiendo286-lab.github.io/Qu-n-tr-cafe/';
assert.equal(trangDieuKhien(W + '#/quan-ly/chot-thang/luong-ngay?thang=2026-11'), true);
assert.equal(trangDieuKhien(W + 'index.html#/quan-ly/chot-thang/luong-ngay'), true);
assert.equal(trangDieuKhien(W + '#/ke-toan/fabi'), false);
assert.equal(trangDieuKhien('https://evil.example/Qu-n-tr-cafe/#/quan-ly/chot-thang/luong-ngay'), false);
assert.equal(trangDieuKhien('https://tiendo286-lab.github.io/khac/#/quan-ly/chot-thang/luong-ngay'), false);
assert.equal(lenhHopLe({ v: 1, type: 'state' }), true);
assert.equal(lenhHopLe({ v: 1, type: 'run', month: '2026-11' }), true);
assert.equal(lenhHopLe({ v: 1, type: 'run', month: '2026-1' }), false);
assert.equal(lenhHopLe({ v: 1, type: 'run' }), false);
assert.equal(lenhHopLe({ v: 1, type: 'state', url: 'x' }), false);
assert.equal(lenhHopLe({ v: 1, type: 'enable', value: true }), false);   // web không tắt / bật lịch được
const v = webView({ enabled: true, run: { status: 'success', month: '2026-12', message: 'ok', finished: 5 }, last: { '2026-12': { at: 5, trang: 'da_luu' } } }, '0.1.0');
assert.equal(v.bridgeVersion, 1); assert.equal(v.status, 'success'); assert.equal(v.last['2026-12'].trang, 'da_luu');
const big = new Uint8Array(100000).map((_, i) => i % 256);
assert.deepEqual(Uint8Array.from(atob(base64(big)), (c) => c.charCodeAt(0)), big);
// 0.2.0 (phần 3): tìm người trong khung Xếp lịch theo mã ở dòng phụ "<mã>·email" — đúng mã, không nhầm mã trùng đuôi (Review Focus 3)
assert.equal(khopMa('NV01', 'NV01'), true);
assert.equal(khopMa('nv01 · nv01@milano.vn', 'NV01'), true);
assert.equal(khopMa('112', '12'), false);
assert.equal(khopMa('002', '2'), true);
assert.equal(khopMa('12', '112'), false);
assert.equal(khopMa('0012·a@b.vn', '12'), true);
assert.equal(khopMa('12a', '12'), false);
assert.equal(khopMa('', ''), false);
assert.equal(khopMa(null, '12'), false);
// cột ngày trên Lịch làm việc HRM
assert.equal(thuCot('2026-12-14'), 'T2 - 14/12');
assert.equal(thuCot('2026-12-20'), 'CN - 20/12');
assert.equal(thuCot('2027-01-02'), 'T7 - 02/01');
// tự tải lại khi bản trên đĩa khác bản đang chạy
assert.equal(canTaiLai('0.2.1', '0.2.0'), true);
assert.equal(canTaiLai('0.2.0', '0.2.0'), false);
assert.equal(canTaiLai(null, '0.2.0'), false);
assert.equal(canTaiLai('', '0.2.0'), false);
assert.equal(canTaiLai('abc', '0.2.0'), false);
// lượt máy: mỗi 15 phút, không chạy trùng lượt lấy file 08:30 (đang chạy / tới giờ mà hôm nay chưa xong)
assert.equal(denLuotMay({ enabled: true, okDay: '2026-12-15' }, t0830 + 3600000), true);
assert.equal(denLuotMay({ enabled: false, okDay: '2026-12-15' }, t0830 + 3600000), false);
assert.equal(denLuotMay({ enabled: true }, t0830), false);   // 08:30 hôm nay chưa lấy file → để lượt lấy file chạy trước
assert.equal(denLuotMay({ enabled: true }, t0829), true);    // trước 08:30: lượt máy chạy được
assert.equal(denLuotMay({ enabled: true, may: false, okDay: '2026-12-15' }, t0830 + 3600000), false);   // anh tắt máy sửa HRM ở cửa sổ tiện ích
// mã sổ ở cuối ghi chú phiếu do máy lập ("… · M123") — như timMaSo của web
assert.equal(maGhiChu('x2 ca Tối 14/12 · M123'), 'M123');
assert.equal(maGhiChu('abc ·M12 '), 'M12');
assert.equal(maGhiChu('abc M12'), null);
assert.equal(maGhiChu('abc · M12x'), null);
assert.equal(maGhiChu('M5 · ghi chú'), null);
assert.equal(maGhiChu(null), null);
// Tính lại lương: chỉ khi đọc đủ mọi dòng bảng lương HRM và dòng nào cũng "Chưa gửi phiếu lương"
const CG = 'Chưa gửi phiếu lương';
assert.deepEqual(chuaGui([CG, CG], 2), { duoc: true, vi: '' });
assert.equal(chuaGui([CG, 'Đã gửi phiếu lương'], 2).duoc, false);
assert.match(chuaGui([CG, 'Đã gửi phiếu lương'], 2).vi, /1 dòng "Đã gửi phiếu lương"/);
assert.equal(chuaGui([CG], 2).duoc, false);        // chưa đọc hết
assert.match(chuaGui([CG], 2).vi, /1\/2/);
assert.equal(chuaGui([], 0).duoc, false);          // bảng trống
assert.equal(chuaGui([CG, ''], 2).duoc, false);    // ô trạng thái trống — không chắc thì không bấm
assert.match(chuaGui([CG, 'Đã gửi phiếu lương'], 2).vi, /máy không bấm Tính lại lương/);
assert.match(chuaGui([CG, 'Đã gửi phiếu lương'], 2, 'sửa lịch / phiếu').vi, /1 dòng "Đã gửi phiếu lương" — máy không sửa lịch \/ phiếu/);   // rà soát I1: kiểm trước khi sửa
assert.match(chuaGui([CG], 2, 'sửa lịch / phiếu').vi, /1\/2 .*máy không sửa lịch \/ phiếu/);
// giờ ở cuối thông báo chuông HRM (rà soát M4: chỉ nhận thông báo của lần xuất vừa bấm)
const TB = (ky, gio) => `Tải xuống lương theo công ty Bấm để tải về file kỳ lương ${ky} ${gio}`;
const K12 = '01/12/2026 - 31/12/2026', K11 = '01/11/2026 - 30/11/2026';
assert.equal(gioThongBao(TB(K12, '15/12/2026 23:35')), '2026-12-15 23:35');
assert.equal(gioThongBao(TB(K12, '')), null);
assert.equal(gioThongBao(null), null);
assert.equal(chonThongBao([TB(K12, '16/12/2026 08:31'), TB(K12, '16/12/2026 08:00')], K12, '2026-12-16 08:30'), 0);
assert.equal(chonThongBao([TB(K12, '16/12/2026 08:00')], K12, '2026-12-16 08:30'), -1);             // bản xuất cũ (anh xuất tay lúc 08:00) → không nhận
assert.equal(chonThongBao([TB(K11, '16/12/2026 08:31'), TB(K12, '16/12/2026 08:31')], K12, '2026-12-16 08:30'), 1);   // đúng kỳ
assert.equal(chonThongBao(['Đã tính toán xong lương kỳ lương ' + K12 + ' 16/12/2026 08:31', TB(K12, '16/12/2026 08:29')], K12, '2026-12-16 08:30'), 1);   // lệch đồng hồ ≤ 2 phút
assert.equal(chonThongBao([TB(K12, '16/12/2026 08:27')], K12, '2026-12-16 08:30'), -1);
assert.equal(chonThongBao([TB(K12, '01/01/2027 00:00')], K12, '2026-12-31 23:59'), 0);            // qua năm
assert.equal(chonThongBao([TB(K12, '16/12/2026 08:31')], K12, ''), -1);                            // thiếu giờ bấm → không nhận
assert.equal(chonThongBao(null, K12, '2026-12-16 08:30'), -1);
// Thêm từ Excel: HRM báo hợp lệ đúng n dòng, không dòng lỗi
assert.equal(hopLeDu(['Quay lại', 'Hợp lệ (3)', 'Thêm phiếu cộng tiền'], 3), true);
assert.equal(hopLeDu(['Hợp lệ (2)'], 3), false);
assert.equal(hopLeDu(['Hợp lệ (3)', 'Không hợp lệ (1)'], 3), false);
assert.equal(hopLeDu(['Hợp lệ (3)', 'Không hợp lệ (0)'], 3), true);
assert.equal(hopLeDu(['Hợp lệ (3)', 'Lỗi (2)'], 3), false);
assert.equal(hopLeDu(['Tiếp tục'], 1), false);
assert.equal(hopLeDu(['Hợp lệ (0)'], 0), false);   // file không có dòng nào thì không lập
// hàng ca trên Lịch làm việc: tên + giờ, bỏ khoảng trắng, không phân biệt hoa thường
assert.equal(cungHang('Ca Sáng06:45 - 12:30', 'Ca Sáng', '06:45 - 12:30'), true);
assert.equal(cungHang('Ca sáng 06:45-12:30', 'Ca Sáng', '06:45 - 12:30'), true);
assert.equal(cungHang('Full time ca sáng06:45 - 15:00', 'Ca Sáng', '06:45 - 12:30'), false);
assert.equal(cungHang('Ca Sáng06:45 - 12:30', '', ''), false);
// các bước máy làm một lượt: lịch → xoá phiếu → lập phiếu (rà soát M3: xoá trước, kẻo hai phiếu cùng lúc); tìm phiếu theo kỳ lương các tháng của lượt (tuần vắt hai tháng)
const VM = { tu: '2026-12-28', thang: ['2026-12', '2027-01'],
  lich: [{ id: 5, them: false, cs: 'Milano coffee LHP', ngay: '2026-12-29', ca: 'Ca tối', caGio: '17:30 - 23:00', ma: '012' },
    { id: 6, them: true, cs: 'Milano coffee LHP', ngay: '2027-01-02', ca: 'Ca Sáng', caGio: '06:45 - 12:30', ma: 7 }],
  phieu: [{ loai: 'cong', trang: 'plus', loaiPhieu: 'Phiếu cộng tiền khác', cs: 'Milano coffee LHP', ten: 'a.xlsx', n: 2, ids: [7, 8],
    dong: [{ id: 7, loai: 'cong', cs: 'LHP', ma: '008', ten: 'Web 8', d: '2026-12-29', tien: 1000, gc: 'x2' }, { id: 8, loai: 'cong', cs: 'LHP', ma: ' 012 ', ten: 'Web 12', d: '2026-12-30', tien: 2000, gc: 'x2' }] }],
  xoaPhieu: [{ id: 9, trang: 'minus', maSo: 'M9', ngay: '2027-01-01', ma: '3', cs: 'Milano Coffee Hồ Sen' }] };
const BM = buocMay(VM);
assert.deepEqual(BM.map((b) => b.lenh), ['lich', 'lich', 'xoaphieu', 'phieu']);
assert.deepEqual(BM.map((b) => b.ids), [[5], [6], [9], [7, 8]]);
const [BL0, BL1, BX, BP] = BM;
assert.ok(BM.every((b) => !b.loi));
assert.equal(BL0.url, 'https://hrm.ipos.vn/work-schedule?view=SHIFT');
assert.deepEqual(BL0.args, { cs: 'Milano coffee LHP', ngay: '2026-12-29', ca: 'Ca tối', caGio: '17:30 - 23:00', ma: '012', them: false });
assert.equal(BL1.args.ma, '7');
assert.equal(BP.url, 'https://hrm.ipos.vn/salary/plus');
assert.deepEqual(BP.args, { trang: 'plus', cs: 'Milano coffee LHP', loaiPhieu: 'Phiếu cộng tiền khác', ten: 'a.xlsx', n: 2 });   // file dựng sau khi có email (web filePhieuMay)
assert.deepEqual(BP.dong, VM.phieu[0].dong);
assert.deepEqual(BP.ma, ['008', '012']);
assert.deepEqual(BP.tim, { cs: 'Milano coffee LHP', ky: ['Tháng 12 năm 2026', 'Tháng 01 năm 2027'], ma: ['M7', 'M8'] });
assert.equal(BX.url, 'https://hrm.ipos.vn/salary/minus');
assert.deepEqual(BX.args, { trang: 'minus', cs: 'Milano Coffee Hồ Sen', ky: 'Tháng 01 năm 2027', maSo: 'M9' });
assert.deepEqual(BX.tim, { cs: 'Milano Coffee Hồ Sen', ky: ['Tháng 01 năm 2027'], ma: ['M9'] });
assert.match(buocMay({ lich: [{ id: 1, them: true, cs: 'X', ngay: '2026-12-14', ca: '', caGio: '', ma: '1' }] })[0].loi, /hàng ca/);
const d12 = [{ id: 1, ma: '1' }, { id: 2, ma: '2' }];
assert.match(buocMay({ thang: ['2026-12'], phieu: [{ trang: 'plus', cs: 'X', loaiPhieu: 'P', ten: 'a', n: 3, ids: [1, 2], dong: d12 }] })[0].loi, /số dòng/);
assert.match(buocMay({ thang: ['2026-12'], phieu: [{ trang: 'plus', cs: 'X', loaiPhieu: 'P', ten: 'a', n: 2, ids: [1, 2], dong: d12.slice(0, 1) }] })[0].loi, /số dòng/);
assert.match(buocMay({ thang: ['2026-12'], phieu: [{ trang: 'plus', cs: 'X', loaiPhieu: 'P', ten: 'a', n: 2, ids: [1, 3], dong: d12 }] })[0].loi, /số dòng/);
assert.match(buocMay({ thang: ['2026-12'], phieu: [{ trang: 'plus', cs: 'X', loaiPhieu: 'P', ten: 'a', n: 2, ids: [1, 2] }] })[0].loi, /thiếu/);
assert.match(buocMay({ thang: ['2026-12'], phieu: [{ trang: 'plus', cs: 'X', loaiPhieu: 'P', ten: 'a', n: 2, ids: [1, 2], dong: [{ id: 1, ma: '1' }, { id: 2, ma: ' ' }] }] })[0].loi, /mã nhân viên/);
assert.equal(buocMay({ thang: ['2026-12'], phieu: [{ trang: 'plus', cs: 'X', loaiPhieu: 'P', ten: 'a', n: 2, ids: [1, 2], dong: d12 }] })[0].loi, undefined);
assert.match(buocMay({ xoaPhieu: [{ id: 2, trang: 'khac', maSo: 'M2', ngay: '2026-12-01', cs: 'X' }] })[0].loi, /trang/);
assert.deepEqual(buocMay({ tu: null, lich: [], phieu: [], xoaPhieu: [] }), []);
assert.deepEqual(buocMay(null), []);
// Danh sách nhân viên HRM (tiện ích đọc mã · email · họ tên) → email của đúng các mã cần lập phiếu; HRM bắt buộc Email NV (thử thật 16/12)
const DS = [{ ma: '008', email: 'a8@vi.du', ten: 'Hrm Tám' }, { ma: '012', email: '', ten: 'Hrm 12' }, { ma: 'TV3', email: ' tv3@vi.du ', ten: 'Hrm TV3' },
  { ma: '15', email: 'x@vi.du', ten: 'A' }, { ma: '015', email: 'y@vi.du', ten: 'B' }, { ma: '20', email: 'khong-phai-email', ten: 'C' }];
assert.deepEqual(chonNhanVien(DS, ['8', 'tv3', '012', '20', '99']), { 8: { ma: '008', email: 'a8@vi.du', ten: 'Hrm Tám' }, tv3: { ma: 'TV3', email: 'tv3@vi.du', ten: 'Hrm TV3' } });
assert.throws(() => chonNhanVien(DS, ['15']), /2 người mã 15/);   // hai người cùng mã → không đoán
assert.deepEqual(chonNhanVien(DS, []), {});
assert.deepEqual(chonNhanVien(null, ['8']), {});
// lượt máy lỗi → 1 giờ sau mới thử lại (không ghi nhật ký lỗi mỗi 15 phút)
const tLoi = t0830 + 3600000;
assert.equal(denLuotMay({ enabled: true, okDay: '2026-12-15', mayLoiAt: tLoi }, tLoi + 59 * 60000), false);
assert.equal(denLuotMay({ enabled: true, okDay: '2026-12-15', mayLoiAt: tLoi }, tLoi + 60 * 60000), true);
// 0.3.0 (bước 2, anh Tiến chốt 17/12): bù giờ quên chấm công ở Bảng chấm công HRM.
// Một khối giờ trong ô ngày: "06:55 - QCO" = quên chấm ra, "QCI - 12:30" = quên chấm vào, "06:55 - 12:35" = đủ; chữ khác → null (máy không bấm).
assert.deepEqual(oQuen('06:55 - QCO'), { vao: '06:55', ra: null, quen: 'ra' });
assert.deepEqual(oQuen('QCI - 12:30'), { vao: null, ra: '12:30', quen: 'vao' });
assert.deepEqual(oQuen('06:55 - 12:35'), { vao: '06:55', ra: '12:35', quen: null });
assert.deepEqual(oQuen(' 6:55  -  QCO '), { vao: '06:55', ra: null, quen: 'ra' });
assert.equal(oQuen('QCI - QCO'), null);                      // quên cả hai giờ: máy không bù
assert.equal(oQuen('06:43 - 12:30 12:30 - 18:00'), null);    // hai khối trong một ô: đọc từng khối riêng
assert.equal(oQuen('25:10 - QCO'), null);
assert.equal(oQuen('Đã xin nghỉ'), null);
assert.equal(oQuen(''), null);
assert.equal(oQuen(null), null);
// nút tuần ở ô chọn kỳ Bảng chấm công ("Tuần 51/2026 14/12 – 20/12"): thứ Hai / Chủ nhật của tuần có ngày đó
assert.deepEqual(tuanNhan('2026-12-17'), { dau: '14/12', cuoi: '20/12' });
assert.deepEqual(tuanNhan('2026-12-14'), { dau: '14/12', cuoi: '20/12' });
assert.deepEqual(tuanNhan('2026-12-20'), { dau: '14/12', cuoi: '20/12' });
assert.deepEqual(tuanNhan('2027-01-01'), { dau: '28/12', cuoi: '03/01' });
// ca ở hộp Thông tin công ("Ca Sáng [06:45-12:30]") đúng ca HRM của việc; bỏ khoảng trắng, không phân biệt hoa thường; web không ghi ca → không kiểm
assert.equal(caKhop('Ca Sáng [06:45-12:30]', 'Ca Sáng'), true);
assert.equal(caKhop('Ca Chiều [12:30-17:30]', 'Ca Sáng'), false);
assert.equal(caKhop('ca sáng[06:45-12:30]', 'Ca  Sáng'), true);
assert.equal(caKhop('Ca Sáng', 'ca sáng'), true);
assert.equal(caKhop('Ca Sáng Full [06:45-15:00]', 'Ca Sáng'), false);   // tên ca khác chỉ trùng phần đầu
assert.equal(caKhop('Ca Sáng [06:45-12:30]', ''), true);
assert.equal(caKhop('', 'Ca Sáng'), false);
// bước bù giờ: SAU CÙNG, sau lịch và xoá / lập phiếu (rà soát cuối I2: bù giờ lỗi thì phiếu tiền của tuần đã lập rồi); lý do ghi trên HRM kết thúc bằng mã sổ
const G1 = { id: 21, cs: 'Milano coffee LHP', ngay: '2026-12-17', ma: ' 901 ', ten: 'Web 901', ben: 'ra', gio: '12:35', cu: '06:55', caHrm: 'Ca Sáng', maSo: 'M21' };
const BG = buocMay({ ...VM, gio: [G1] });
assert.deepEqual(BG.map((b) => b.lenh), ['lich', 'lich', 'xoaphieu', 'phieu', 'gio']);
const BGg = BG[4];
assert.equal(BGg.url, 'https://hrm.ipos.vn/timesheet');
assert.deepEqual(BGg.ids, [21]);
assert.deepEqual(BGg.args, { cs: 'Milano coffee LHP', ngay: '2026-12-17', ma: '901', ben: 'ra', gio: '12:35', cu: '06:55', caHrm: 'Ca Sáng', ly: 'Bù giờ ra theo phiếu ca web · M21' });
assert.equal(BGg.loi, undefined);
assert.equal(BGg.vi, 'Bù giờ ra 12:35 17/12 · mã 901 · Milano coffee LHP');
assert.equal(buocMay({ gio: [{ ...G1, ben: 'vao', gio: '06:50', cu: '12:30' }] })[0].args.ly, 'Bù giờ vào theo phiếu ca web · M21');
assert.equal(buocMay({ gio: [{ ...G1, caHrm: undefined }] })[0].args.caHrm, '');
for (const x of [{ cs: '' }, { ma: ' ' }, { ngay: '17/12/2026' }, { ben: 'xx' }, { ben: '' }, { gio: '12:5' }, { gio: '24:00' }, { cu: '' }, { maSo: '' }, { maSo: 'M22' }])
  assert.match(buocMay({ gio: [{ ...G1, ...x }] })[0].loi || '', /^Việc bù giờ thiếu/, `bước bù giờ phải báo lỗi khi ${JSON.stringify(x)}`);
// 0.6.0 (anh Tiến chốt 22/12): máy bù CẢ CA thiếu chấm công — ô có lịch HRM chưa có công; vào – ra theo phiếu ca web; phạt quên 40.000đ do anh chọn;
// lý do trên HRM: "Bù cả ca theo phiếu ca web — anh Tiến chọn · M<id>"
const GC = { id: 31, cs: 'Milano coffee HS', ngay: '2026-12-01', ma: ' 901 ', ten: 'Web 901', ben: 'ca', vao: '12:30', ra: '17:30', phat: false, caHrm: 'Ca Chiều', tg: '12:30 - 17:30', maSo: 'M31' };
const BC = buocMay({ ...VM, gio: [G1, GC] });
assert.deepEqual(BC.map((b) => b.lenh), ['lich', 'lich', 'xoaphieu', 'phieu', 'gio', 'gio']);
const BCc = BC[5];
assert.equal(BCc.url, 'https://hrm.ipos.vn/timesheet');
assert.deepEqual(BCc.ids, [31]);
assert.equal(BCc.lam, true);
assert.deepEqual(BCc.args, { cs: 'Milano coffee HS', ngay: '2026-12-01', ma: '901', ben: 'ca', vao: '12:30', ra: '17:30', phat: false, caHrm: 'Ca Chiều', tg: '12:30 - 17:30', ly: 'Bù cả ca theo phiếu ca web — anh Tiến chọn · M31' });
assert.equal(BCc.loi, undefined);
assert.equal(BCc.vi, 'Bù cả ca 12:30–17:30 01/12 · mã 901 · Milano coffee HS');
// rà soát cuối 22/12: bù cả ca là bước cuối, sau mọi bù giờ (lượt chạy thử dừng ở bù cả ca không chặn bù giờ cùng lượt) — sổ đưa ca trước giờ cũng vậy
assert.deepEqual(buocMay({ gio: [GC, G1, { ...GC, id: 33, maSo: 'M33' }] }).map((b) => b.ids[0]), [G1.id, 31, 33]);
const BCp = buocMay({ gio: [{ ...GC, phat: true }] })[0];
assert.equal(BCp.args.phat, true);
assert.equal(BCp.vi, 'Bù cả ca 12:30–17:30 01/12 · mã 901 · Milano coffee HS · phạt quên');
assert.equal(buocMay({ gio: [{ ...GC, caHrm: undefined, tg: undefined }] })[0].args.caHrm, '');
assert.equal(buocMay({ gio: [{ ...GC, caHrm: undefined, tg: undefined }] })[0].args.tg, '');
for (const x of [{ cs: '' }, { ma: ' ' }, { ngay: '01/12/2026' }, { vao: '' }, { vao: undefined }, { ra: '7:30' }, { ra: '24:00' }, { ra: '12:30' }, { ra: '12:00' }, { phat: undefined }, { phat: 'true' }, { phat: 1 }, { maSo: '' }, { maSo: 'M32' }])
  assert.match(buocMay({ gio: [{ ...GC, ...x }] })[0].loi || '', /^Việc bù cả ca thiếu/, `bước bù cả ca phải báo lỗi khi ${JSON.stringify(x)}`);
// 0.4.0 (phần 4, anh Tiến chốt 17/12): gỡ lịch HRM — bước lịch mang lam (việc mới / Hoàn lại: chỉ việc mới đếm lần thử);
// gỡ mọi lịch của người ở chi nhánh ngày đó (golich, đổi quán) xếp sau lịch, trước xoá phiếu; Hoàn lại golich thêm lại đúng các hàng đã gỡ
const VGo = { ...VM, lich: VM.lich.map((l, i) => ({ ...l, lam: i === 1 })), gio: [G1],
  golich: [{ id: 31, them: false, lam: true, cs: 'Milano coffee LHP', tu: '2026-12-28', ngay: '2026-12-30', ma: ' 012 ', ten: 'Web 12', hang: null },
    { id: 32, them: true, lam: false, cs: 'Milano Coffee Hồ Sen', tu: '2026-12-28', ngay: '2026-12-31', ma: '7', ten: '', hang: [{ ca: 'Ca tối', caGio: '17:30 - 23:00' }] }] };
const BGo = buocMay(VGo);
assert.deepEqual(BGo.map((b) => b.lenh), ['lich', 'lich', 'golich', 'golich', 'xoaphieu', 'phieu', 'gio']);
assert.deepEqual(BGo.map((b) => b.lam), [false, true, true, false, undefined, undefined, true]);
assert.ok(BGo.every((b) => !b.loi));
assert.deepEqual(BGo[2].args, { cs: 'Milano coffee LHP', ngay: '2026-12-30', ma: '012', them: false, hang: null });
assert.equal(BGo[2].url, 'https://hrm.ipos.vn/work-schedule?view=SHIFT');
assert.deepEqual(BGo[2].ids, [31]);
assert.equal(BGo[2].vi, 'Gỡ mọi lịch 30/12 · mã 012 · Milano coffee LHP');
assert.deepEqual(BGo[3].args, { cs: 'Milano Coffee Hồ Sen', ngay: '2026-12-31', ma: '7', them: true, hang: [{ ca: 'Ca tối', caGio: '17:30 - 23:00' }] });
assert.equal(BGo[3].vi, 'Thêm lại lịch 31/12 · mã 7 · Milano Coffee Hồ Sen (1 hàng)');
assert.match(buocMay({ golich: [{ ...VGo.golich[1], hang: [] }] })[0].loi || '', /hàng ca/);
assert.match(buocMay({ golich: [{ ...VGo.golich[1], hang: [{ ca: 'Ca tối', caGio: '' }] }] })[0].loi || '', /hàng ca/);
for (const x of [{ cs: '' }, { ma: ' ' }, { ngay: '30/12/2026' }]) assert.match(buocMay({ golich: [{ ...VGo.golich[0], ...x }] })[0].loi || '', /^Việc gỡ lịch thiếu/, `golich phải báo lỗi khi ${JSON.stringify(x)}`);
// web cũ (không gửi lam): việc thêm lịch là việc mới, gỡ là Hoàn lại — như 0.3.x
assert.deepEqual(buocMay({ lich: [{ ...VM.lich[1] }, { ...VM.lich[0] }] }).map((b) => b.lam), [true, false]);
assert.equal(buocMay({ lich: [{ ...VM.lich[0], lam: true }] })[0].vi, 'Gỡ lịch Ca tối 29/12 · mã 012 · Milano coffee LHP');
// hàng ca đọc ở Lịch làm việc HRM → tên ca + giờ (lệnh lich tìm lại đúng hàng bằng cungHang)
assert.deepEqual(tachHang('Ca Sáng 06:45 - 12:30'), { ca: 'Ca Sáng', caGio: '06:45 - 12:30' });
assert.deepEqual(tachHang('  Full time   15:00-23:00 '), { ca: 'Full time', caGio: '15:00-23:00' });
assert.equal(tachHang('Ca linh hoạt'), null);
assert.equal(tachHang('06:45 - 12:30'), null);
assert.equal(tachHang(''), null);
for (const chu of ['Ca Sáng 06:45 - 12:30', 'Ca tối17:30 - 23:00', 'Full time 15:00-23:00']) { const h = tachHang(chu); assert.equal(cungHang(chu, h.ca, h.caGio), true, `tachHang → cungHang khớp lại "${chu}"`); }
// Dọn file tải tay HRM / IVT / Fabi (22/12): chỉ thư mục Tải về, đủ 1 ngày, đúng 4 trang iPOS
{ const now = Date.parse('2026-12-22T10:00:00Z'), cu = '2026-12-21T09:59:00Z', moi = '2026-12-21T10:01:00Z', DL = '/Users/a/Downloads/';
  const F = (o) => ({ state: 'complete', exists: true, endTime: cu, filename: DL + 'x.xlsx', ...o });
  assert.equal(DON_SAU_MS, 86400000);
  assert.equal(fileCanDon(F({ url: 'https://cdn-hrm.ipos.vn/1y/private/export/a.xlsx' }), now), true, 'file HRM tải tay quá 1 ngày → dọn');
  assert.equal(fileCanDon(F({ url: 'blob:https://ivt.ipos.vn/1234-abcd' }), now), true, 'file IVT (blob) → dọn');
  assert.equal(fileCanDon(F({ url: 'blob:https://fabi.ipos.vn/1234' }), now), true, 'file Fabi (blob) → dọn');
  assert.equal(fileCanDon(F({ url: 'blob:https://hrm.ipos.vn/1234' }), now), true, 'danh sách nhân viên HRM → dọn');
  assert.equal(fileCanDon(F({ url: 'https://x.vn/r', finalUrl: 'https://cdn-hrm.ipos.vn/a.xlsx' }), now), true, 'chuyển hướng tới HRM → dọn');
  assert.equal(fileCanDon(F({ url: 'data:application/vnd.ms-excel;base64,AA', referrer: 'https://ivt.ipos.vn/report' }), now), true, 'file data: tạo trên trang IVT → dọn');
  assert.equal(fileCanDon(F({ url: 'C:\\x', filename: 'C:\\Users\\a\\Downloads\\x.xlsx' }), now), false, 'nguồn lạ → không dọn');
  assert.equal(fileCanDon(F({ url: 'https://cdn-hrm.ipos.vn/a.xlsx', filename: 'C:\\Users\\a\\Downloads\\x.xlsx' }), now), true, 'Windows: thư mục Downloads → dọn');
  assert.equal(fileCanDon(F({ url: 'https://cdn-hrm.ipos.vn/a.xlsx', endTime: moi }), now), false, 'chưa đủ 1 ngày → giữ');
  assert.equal(fileCanDon(F({ url: 'https://cdn-hrm.ipos.vn/a.xlsx', endTime: undefined, startTime: cu }), now), true, 'không có giờ xong thì lấy giờ bắt đầu');
  assert.equal(fileCanDon(F({ url: 'https://cdn-hrm.ipos.vn/a.xlsx', endTime: undefined }), now), false, 'không có giờ → giữ');
  assert.equal(fileCanDon(F({ url: 'https://cdn-hrm.ipos.vn/a.xlsx', filename: '/Users/a/Desktop/x.xlsx' }), now), false, 'anh lưu chỗ khác (Desktop) → giữ');
  assert.equal(fileCanDon(F({ url: 'https://cdn-hrm.ipos.vn/a.xlsx', filename: DL + 'Lưu/x.xlsx' }), now), false, 'thư mục con trong Tải về → giữ');
  assert.equal(fileCanDon(F({ url: 'https://cdn-hrm.ipos.vn/a.xlsx', state: 'in_progress' }), now), false, 'đang tải → giữ');
  assert.equal(fileCanDon(F({ url: 'https://cdn-hrm.ipos.vn/a.xlsx', exists: false }), now), false, 'file đã mất → bỏ qua');
  assert.equal(fileCanDon(F({ url: 'https://mail-attachment.googleusercontent.com/a', referrer: 'https://hrm.ipos.vn/' }), now), false, 'tệp Gmail (dù mở từ HRM) → giữ');
  assert.equal(fileCanDon(F({ url: 'https://hrm.ipos.vn.gia.com/a.xlsx' }), now), false, 'tên miền giả → giữ');
  assert.equal(fileCanDon(F({ url: 'https://fake.vn/a', referrer: 'https://hrm.ipos.vn/' }), now), false, 'chỉ trang dẫn là HRM, file từ nơi khác → giữ');
  assert.equal(fileCanDon(F({ url: 'https://tiendo286-lab.github.io/Qu-n-tr-cafe/a.zip' }), now), false, 'file xuất từ web Milano → giữ (anh chọn HRM / IVT / Fabi)');
  assert.equal(fileCanDon(null, now), false); }
// hrm_page.js phải tự chứa (Chrome chỉ chép thân hàm vào trang HRM): chép y hệt các hàm đã thử ở trên của core.mjs
const SRC = readFileSync(new URL('./hrm_page.js', import.meta.url), 'utf8').replace(/\s+/g, ' ');
for (const f of [khopMa, thuCot, maGhiChu, chuaGui, hopLeDu, cungHang, chonNhanVien, gioThongBao, chonThongBao, oQuen, tuanNhan, caKhop, tachHang]) assert.ok(SRC.includes(f.toString().replace(/\s+/g, ' ')), `hrm_page.js phải chép y hệt hàm ${f.name} của core.mjs`);
console.log('core.mjs: đạt hết');
