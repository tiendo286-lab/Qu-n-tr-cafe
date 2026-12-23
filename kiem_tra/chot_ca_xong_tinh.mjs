// Bài thử hàm thuần docs/js/chot_ca_xong_tinh.js (trang Chốt ca thành công, 23/12/2026). Chạy: node kiem_tra/chot_ca_xong_tinh.mjs
import { KHAC, fmtSo, ketQuaChu, soDong, tenTep, xongModel } from '../docs/js/chot_ca_xong_tinh.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const row = (rows, k) => (rows || []).find((x) => x.k === k);

// Phiếu mẫu theo hình dạng app_ca_get (tên giả)
const R0 = {
  id: 811, branch_code: 'LHP', shift: 'Sáng', work_date: '2026-12-23', status: 'hoan_thanh',
  completed_at: '2026-12-23 12:31:53', completed_by_name: '49 – Nhân viên A',
  opening_cash: 1000000, ipos_opening: 1000000, pos_cash: 3078000, pos_transfer: 2270000, total_revenue: 5348000,
  cash_counted: 3687000, reported_transfer: 2250000,
  moves: [
    { id: 1, kind: 'tien_mat', note: 'Chi mua đá', amount: -36000 },
    { id: 2, kind: 'tien_mat', note: 'Chi trả hàng ShopeeFood', amount: -475000 },
    { id: 3, kind: 'tien_mat', note: 'Thu khách gửi lại', amount: 120000 },
    { id: 4, kind: 'tien_mat', note: 'Đổi tiền', amount: -200000, exchange_key: 'x1' },
    { id: 5, kind: 'chuyen_khoan', note: 'Đổi tiền', amount: 200000, exchange_key: 'x1' },
  ],
  debts: [
    { id: 21, table_name: 'Bàn 17', amount: 68000, kind: 'muon', closed_at: null },
    { id: 22, table_name: 'Bàn 30', amount: 106000, kind: 'bill', closed_at: '2026-12-23 17:00:00', closed_report_id: 812 },
  ],
  open_debts: [
    { id: 9, table_name: 'Bàn 31', amount: 73000, closed_report_id: 811, collect_kind: 'tien_mat', from_date: '2026-12-18', from_shift: 'Sáng' },
    { id: 8, table_name: 'Bàn 5', amount: 50000, closed_report_id: null },
  ],
  staff: [
    { employee_id: 1, code: '1', name: 'Nhân viên A', worked: 1, time_in: '07:00', time_out: '12:30' },
    { employee_id: 2, code: '2', name: 'Nhân viên B', worked: 1, time_in: '07:00', time_out: '12:30', cash_paid: 50000 },
    { employee_id: 3, code: '3', name: 'Nhân viên C', worked: 0, absent_reason: 'ốm' },
  ],
  handover: [{ id: 1, content: 'Máy xay số 2 kêu to' }, { id: 2, content: 'Còn 1 thùng sữa' }],
  goods_status: 'khong', goods: [],
  ket_qua: { tm_left: 0, ck_left: -20000, bank_ok: false, bank_received: null },
};
const M = xongModel(R0, { gio: { start: '07:00', end: '12:30' } });

ok(tenTep({ branch_code: 'ĐK', shift: 'Tối', work_date: '2026-12-22' }) === 'DK_Toi_22-12.png', 'tên tệp bỏ dấu, chữ Đ');
ok(tenTep(R0) === 'LHP_Sang_23-12.png', 'tên tệp LHP Sáng 23/12');
ok(M.dau.quan === 'LHP' && M.dau.ca === 'Sáng' && M.dau.ngay === '23/12' && M.dau.gio === '07:00–12:30', 'đầu trang: quán, ca, ngày, khung giờ');
ok(M.dau.guiLuc === '12:31' && M.dau.nguoiGui === '49 – Nhân viên A' && M.soPhieu === 811, 'giờ gửi, người gửi, số phiếu');
ok(M.anTien === false, 'người trong ca thấy tiền');
ok(M.ketQua && M.ketQua.coSo && M.ketQua.tm.left === 0 && M.ketQua.ck.left === -20000, 'kết quả tiền lấy từ ket_qua');
ok(xongModel({ ...R0, an_bot: true }).ketQua.coSo === false, 'bị giấu lương người khác (an_bot, tệp 256): bỏ qua ket_qua nếu máy chủ còn gửi (tệp 358)');
ok(xongModel({ ...R0, ket_qua: null, money: { tm_left: 3000, ck_left: 0, bank_ok: true, bank_received: 2270000 } }).ketQua.tm.left === 3000, 'quản lý: lấy từ money');

const tm = M.tien.tm, ck = M.tien.ck;
ok(row(tm, 'Đầu ca').v === 1000000 && row(tm, 'Bán (Fabi)').v === 3078000, 'TM: đầu ca, bán Fabi');
ok(row(tm, 'Đếm được').v === 3687000 && row(tm, 'Đếm được').dam, 'TM: đếm được (đậm)');
ok(!row(tm, 'Phải có') && !row(tm, KHAC) && !row(ck, 'Phải nhận') && !row(ck, KHAC), 'không dòng tự suy Phải có / Phải nhận / Khác (rà soát 23/12: lộ lương người khác, lệch số sau khi quản lý sửa)');
ok(!row(xongModel({ ...R0, ket_qua: null, money: { tm_left: 3000, ck_left: 0 } }).tien.tm, KHAC), 'quản lý (money) cũng không có dòng Khác');
ok(row(tm, 'Lương tiền mặt').v === -50000 && row(tm, 'Cho nợ / mượn').v === -68000 && row(tm, 'Thu nợ').v === 73000, 'TM: lương, cho mượn, thu nợ');
ok(row(tm, 'Luân chuyển').v === -200000 && row(ck, 'Luân chuyển').v === 200000, 'luân chuyển TM ↔ CK');
ok(row(ck, 'Hotline báo').v === 2250000, 'CK: hotline báo');
ok(M.tien.tongFabi === 5348000, 'tổng doanh thu Fabi');
ok(row(xongModel({ ...R0, ket_qua: { ...R0.ket_qua, bank_ok: true, bank_received: 2240000 } }).tien.ck, 'Ngân hàng nhận').v === 2240000, 'CK: ngân hàng nhận khi kế toán đã nhập');

ok(M.thuChi.length === 3 && !M.thuChi.some((x) => x.nd === 'Đổi tiền'), 'thu chi bỏ khoản luân chuyển');
ok(M.thuChi[0].pm === 'Tiền mặt' && M.thuChi[0].amount === -36000, 'thu chi: hình thức, số tiền');
ok(M.luanChuyen === 200000, 'tổng luân chuyển sang CK');
ok(M.noMoi.length === 2 && M.noMoi[1].daTra === true && M.noMoi[0].daTra === false, 'nợ mới, khoản đã trả');
ok(M.traNo.length === 1 && M.traNo[0].ten === 'Bàn 31' && M.traNo[0].pm === 'Tiền mặt', 'khách trả nợ cũ trong ca');
ok(M.nguoi.length === 3 && M.nguoi[0].gio === '07:00 – 12:30' && M.nguoi[2].nghi === 'ốm', 'người làm ca, người nghỉ');
ok(M.banGiao.length === 2 && M.banGiao[0] === 'Máy xay số 2 kêu to', 'bàn giao');
ok(M.hang === 'Không nhận hàng trong ca', 'nhận hàng');

const A = xongModel({ ...R0, an_tien: true });
ok(A.anTien && A.tien === null && A.ketQua === null && A.thuChi.length === 0 && A.noMoi.length === 0 && A.traNo.length === 0, 'người ngoài ca: không phần tiền nào');
ok(A.nguoi.length === 3 && A.banGiao.length === 2, 'người ngoài ca: vẫn thấy người làm, bàn giao');

const C = xongModel({ ...R0, ket_qua: null, money: null });
ok(C.ketQua && C.ketQua.coSo === false, 'máy chủ chưa gửi kết quả: không số lệch');
ok(row(C.tien.tm, 'Đếm được').v === 3687000, 'máy chủ chưa gửi kết quả: vẫn có Đếm được');

const DT = xongModel({ ...R0, an_doanh_thu: true, pos_cash: null, pos_transfer: null, total_revenue: null });
ok(!row(DT.tien.tm, 'Bán (Fabi)') && !row(DT.tien.ck, 'Bán (Fabi)') && DT.tien.tongFabi === null, 'không được xem doanh thu (an_doanh_thu): không dòng Bán (Fabi), không tổng Fabi');

const E = xongModel({ ...R0, moves: [], debts: [], open_debts: [], handover: [], staff: [], goods_status: null });
ok(E.thuChi.length === 0 && E.noMoi.length === 0 && E.banGiao.length === 0 && E.nguoi.length === 0 && E.hang === 'Không nhận hàng trong ca', 'phiếu trống không lỗi');
ok(xongModel({ ...R0, goods_status: 'thieu', goods_note: 'thiếu 2 hộp sữa' }).hang === 'Nhận thiếu · thiếu 2 hộp sữa', 'nhận hàng thiếu kèm ghi chú');
ok(xongModel({ ...R0, completed_at: null }).dau.guiLuc === '', 'chưa có giờ gửi');

ok(fmtSo(1234567) === '1.234.567' && fmtSo(-511000) === '−511.000' && fmtSo(0) === '0' && fmtSo(null) === '—', 'định dạng số');
ok(soDong({ k: 'Thu', v: 120000 }) === '+120.000' && soDong({ k: 'Chi', v: -511000 }) === '−511.000' && soDong({ k: 'Đầu ca', v: 1000000 }) === '1.000.000', 'số từng dòng: thu chi có dấu, đầu ca không');
ok(soDong({ k: 'Đếm được', v: 3687000 }) === '3.687.000' && soDong({ k: 'Hotline báo', v: null }) === '—', 'số dòng tổng không dấu, thiếu số ghi —');
ok(ketQuaChu(0).chu === '✓ khớp' && ketQuaChu(0).ok && ketQuaChu(-20000).chu === 'lệch −20.000' && !ketQuaChu(-20000).ok && ketQuaChu(3000).chu === 'lệch +3.000', 'chữ kết quả khớp / lệch');

console.log(`${n - hong.length}/${n} ĐẠT`);
hong.forEach((m) => console.log('  HỎNG:', m));
if (hong.length) process.exit(1);
