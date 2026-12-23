// node kiem_tra/chot_thang_mot_trang.mjs — phần tính thêm ở tệp 282 (Chốt tháng một trang) trong docs/js/chot_thang_tinh.js
import './_dem_jsc.js';   // jsc không có console / process
import { NO_TT, thuTheoNgay, nhomNo, trungNo, viecGhepLuong, danhSachViec, suaThangXem, noLc, thuNhieu, thuNhieuTu } from '../docs/js/chot_thang_tinh.js';
let ok = 0, bad = 0; const dat = (t, c, x) => { if (c) ok++; else { bad++; console.log('  HỎNG', t, JSON.stringify(x)); } };

// ----- 1. bảng thu theo ngày
const D = { totals: { revenue: 1500000, thu: 250000 },
  moves: [{ report_id: 1, shift: 'Sáng', date: '2026-11-02', amount: 200000, note: 'Bán vỏ thùng', excluded: false, category_id: 7 },
    { report_id: 1, shift: 'Sáng', date: '2026-11-02', amount: 90000, note: 'Khách đền', excluded: true, set: false },   // chưa chọn mục → chưa tính
    { report_id: 2, shift: 'Chiều', date: '2026-11-02', amount: -30000, note: 'Mua đá', excluded: false }],
  entries: [{ id: 5, kind: 'thu', entry_date: '2026-11-03', amount: 50000, note: 'Thanh lý ghế' }, { id: 6, kind: 'chi', entry_date: '2026-11-03', amount: 99000, note: 'Điện' }],
  ext: [{ kind: 'chi', date: '2026-11-03', amount: 1000, note: 'x' }] };
const STC = { cas: [{ id: 1, date: '2026-11-02', shift: 'Sáng', nv_raw: { revenue: 600000 }, done: {} }, { id: 2, date: '2026-11-02', shift: 'Chiều', nv_raw: { revenue: 400000 }, done: null },
  { id: 3, date: '2026-11-03', shift: 'Sáng', nv: { revenue: 500000 } }] };
let T = thuTheoNgay(D, STC);
dat('1 hai ngày, xếp theo ngày', T.rows.length === 2 && T.rows[0].date === '2026-11-02' && T.rows[1].date === '2026-11-03', T.rows.map((r) => r.date));
dat('1 ngày 02: doanh thu 2 ca cộng lại, thu khác chỉ khoản đã có mục', T.rows[0].dt === 1000000 && T.rows[0].thu === 200000 && T.rows[0].tong === 1200000 && T.rows[0].cas.length === 2 && T.rows[0].khoan.length === 1, T.rows[0]);
dat('1 ngày 03: khoản thu thêm tay vào thu khác, khoản chi không vào', T.rows[1].dt === 500000 && T.rows[1].thu === 50000 && T.rows[1].khoan[0].src === 'ngoai', T.rows[1]);
dat('1 tổng cuối bảng + khớp số đầu trang', T.tong.dt === 1500000 && T.tong.thu === 250000 && T.tong.tong === 1750000 && T.khopDt && T.khopThu, T.tong);
dat('1 lệch số đầu trang thì báo', !thuTheoNgay({ ...D, totals: { revenue: 1, thu: 250000 } }, STC).khopDt);
dat('1 không có dữ liệu: bảng trống, không lỗi', thuTheoNgay({}, null).rows.length === 0 && thuTheoNgay(null, null).tong.tong === 0);

// ----- 2. chia nhóm nợ
const ds = [{ id: 1, name: 'Bàn 5', amount: 60000, grp: 'khach', date: '2026-11-02', closed_at: null },
  { id: 2, name: 'Anh A', amount: 40000, grp: 'khach', date: '2026-11-03', closed_at: '2026-11-05 10:00', collect_kind: 'tien_mat' },
  { id: 3, name: 'Chị B', amount: 70000, grp: 'khach', date: '2026-11-04', closed_at: '2026-11-30 10:00', collect_kind: 'quan_chiu' },
  { id: 4, name: 'Anh C', amount: 30000, grp: 'khach', date: '2026-11-04', closed_at: '2026-11-30 10:00', collect_kind: 'tru_luong' },
  { id: 5, name: 'Kho tổng', amount: 555000, grp: 'kho', date: '2026-11-10', closed_at: null }, { id: 6, name: 'kho tổng ', amount: 100000, grp: 'kho', date: '2026-11-11', closed_at: '2026-11-12', collect_kind: 'chuyen_khoan' },
  { id: 7, name: 'Bác V', amount: 200000, grp: 'khac', date: '2026-11-12', closed_at: null }, { id: 8, name: 'Bố', amount: 10000, grp: 'nha', date: '2026-11-12', closed_at: null },
  { id: 9, name: 'Khách cũ', amount: 25000, grp: 'khach', date: '2026-10-20', closed_at: '2026-11-02', collect_kind: 'tien_mat', cu: true },
  { id: 10, name: 'Khách cũ chưa trả', amount: 15000, date: '2026-10-21', closed_at: null, cu: true }];
const rows = noLc({ items: [{ id: 'dn:1', col: 'no', book: 'chi', pm: 'tm', amount: 60000, ca_id: 11, date: '2026-11-02', title: 'Nợ TM: Bàn 5' },
  { id: 'dc:2:1', col: 'no', book: 'thu', pm: 'tm', amount: 40000, ca_id: 12, date: '2026-11-05' }, { id: 'dn:5', col: 'no', book: 'chi', pm: 'ck', amount: 555000, date: '2026-11-10' },
  { id: 'dn:99', col: 'no', book: 'chi', pm: 'tm', amount: 1, date: '2026-11-10' }, { id: 'm:11:lc#1', col: 'lc', book: 'chi', pm: 'tm', amount: 200000, ca_id: 11, date: '2026-11-02' },
  { id: 't:4:chi', col: 'lc', book: 'chi', pm: 'tm', amount: 5, date: '2026-11-03' }, { id: 't:4:thu', col: 'lc', book: 'thu', pm: 'ck', amount: 5, date: '2026-11-03' }] });
const G = nhomNo(ds, rows);
dat('2 khách nợ: 6 dòng (mặc định không có nhóm = khách)', G.khach.length === 6, G.khach.map((x) => x.id));
dat('2 trạng thái từng khoản', G.khach.map((x) => x.tt).join() === 'con,da_thu,quan_chiu,tru_luong,da_thu,con', G.khach.map((x) => x.tt));
dat('2 còn nợ của tháng: chỉ đếm khoản ghi trong tháng (khoản tháng trước không tính vào số chặn)', G.conKhach.n === 1 && G.conKhach.tong === 60000, G.conKhach);
dat('2 gắn dòng ghi nợ / dòng thu vào đúng khoản', G.khach[0].ghi?.id === 'dn:1' && !G.khach[0].thu && G.khach[1].thu?.id === 'dc:2:1' && !G.khach[1].ghi, [G.khach[0], G.khach[1]]);
dat('2 nợ nội bộ: gộp theo người không kể hoa thường, Kho tổng trước', G.noiBo.length === 3 && G.noiBo[0].grp === 'kho' && G.noiBo[0].items.length === 2 && G.noiBo[0].con === 555000 && G.noiBo[0].tong === 655000, G.noiBo);
dat('2 người quen, người nhà nằm ở nợ nội bộ', G.noiBo[1].grp === 'khac' && G.noiBo[1].con === 200000 && G.noiBo[2].grp === 'nha', G.noiBo.map((x) => x.grp));
dat('2 luân chuyển: mỗi phiếu một dòng', G.lc.length === 2, G.lc);
dat('2 dòng không gắn được khoản nợ nào vẫn giữ (không mất)', G.khac.length === 1 && G.khac[0].id === 'dn:99', G.khac);
dat('2 không có dữ liệu: không lỗi', nhomNo(null, null).khach.length === 0 && nhomNo(undefined, []).noiBo.length === 0);

// ----- 2b. nợ tiền mặt của ca (04/12): dòng "Khách mượn – tên" của két ghép vào khoản nợ → có dòng ghi để Sửa / Thành khoản chi / ×
{
  const dsT = [{ id: 21, name: 'Bàn 2', amount: 555000, grp: 'khach', kind: 'muon', report_id: 31, date: '2026-11-10', closed_at: null },
    { id: 22, name: 'Bàn 2', amount: 555000, grp: 'khach', kind: 'muon', report_id: 31, date: '2026-11-10', closed_at: null },   // trùng y hệt → dòng riêng
    { id: 23, name: 'Anh D ', amount: 750000, grp: 'khach', kind: 'muon', report_id: 32, date: '2026-11-13', closed_at: '2026-11-20', collect_kind: 'tien_mat' },   // đã thu vẫn ghép
    { id: 24, name: 'Chị E', amount: 324000, grp: 'khach', kind: 'muon', report_id: 33, date: '2026-11-15', closed_at: null },   // dòng két khác số → không ghép
    { id: 25, name: 'Chị F', amount: 100000, grp: 'khach', kind: 'muon', report_id: 34, date: '2026-11-15', closed_at: null },   // dòng két ở ca khác → không ghép
    { id: 26, name: 'Kho tổng', amount: 200000, grp: 'kho', kind: 'muon', report_id: 35, date: '2026-11-16', closed_at: null },   // nợ nội bộ cũng ghép
    { id: 27, name: 'Ngoài ca', amount: 894000, grp: 'khach', kind: 'ck', report_id: null, fund_out: 0, date: '2026-11-14', closed_at: null }];
  const m = (id, ca, amt, ten) => ({ id, col: 'no', book: 'chi', pm: 'tm', amount: amt, ca_id: ca, date: '2026-11-10', title: `Khách mượn – ${ten}`, meta: 'Khách mượn tiền két (Nợ TM)' });
  const rowsT = noLc({ items: [m('m:31:a#1', 31, 555000, 'Bàn 2'), m('m:31:a#2', 31, 555000, 'Bàn 2'), m('m:32:b#1', 32, 750000, 'Anh D'),
    m('m:33:c#1', 33, 320000, 'Chị E'), m('m:99:d#1', 99, 100000, 'Chị F'), m('m:35:e#1', 35, 200000, 'Kho tổng'),
    { id: 'm:36:x#1', col: 'no', book: 'chi', pm: 'tm', amount: 5000, ca_id: 36, date: '2026-11-17', title: 'Đã thành nợ cũ', meta: 'Đã thành nợ' }] });
  const H = nhomNo(dsT, rowsT); const k = Object.fromEntries(H.khach.map((x) => [x.id, x]));
  dat('2b nợ TM của ca có dòng ghi no_ca, ref = id nợ, đủ để Sửa', k[21].ghi && k[21].ghi.loai === 'no_ca' && k[21].ghi.ref === 21 && k[21].ghi.ca_id === 31 && k[21].ghi.pm === 'tm' && k[21].ghi.amount === 555000 && k[21].ghi.id === 'tm:21', k[21].ghi);
  dat('2b hai khoản trùng y hệt: mỗi khoản một dòng két', k[22].ghi && k[22].ghi.id === 'tm:22', k[22].ghi);
  dat('2b khoản đã thu vẫn ghép (tên có dấu cách thừa)', k[23].ghi && k[23].ghi.id === 'tm:23', k[23].ghi);
  dat('2b khác số / khác ca → không ghép', !k[24].ghi && !k[25].ghi, [k[24].ghi, k[25].ghi]);
  dat('2b nợ nội bộ cũng ghép', H.noiBo[0].items[0].ghi && H.noiBo[0].items[0].ghi.id === 'tm:26', H.noiBo[0].items[0]);
  dat('2b dòng két đã ghép không hiện lặp ở "dòng khác"; dòng không ghép được vẫn giữ', H.khac.map((x) => x.id).sort().join() === 'm:33:c#1,m:36:x#1,m:99:d#1', H.khac.map((x) => x.id));
  dat('2b ghiThem có đủ dòng giả để trang tra', H.ghiThem.map((x) => x.id).sort().join() === 'tm:21,tm:22,tm:23,tm:26', H.ghiThem.map((x) => x.id));
  dat('2b nợ ngoài ca không có dòng ghi', !k[27].ghi);
  dat('2b không có dữ liệu: ghiThem rỗng', nhomNo(null, null).ghiThem.length === 0);
}

// ----- 3. (tệp 290, 08/12/2026: bỏ khung Khoản không tính — không còn hàm khongTinh)

// ----- 4. nghi ghi trùng + việc
const TR = trungNo([{ date: '2026-11-10', amount: 555000, chi: 'x', no: 'Kho' }, { date: '2026-11-10', amount: 555000, no: 'Kho', no_ca: { report_id: 3, shift: 'Sáng' } }]);
dat('4 chia hai loại nghi trùng', TR.chiNo.length === 1 && TR.noCa.length === 1 && TR.n === 2, TR);
dat('4 việc ghép lương: máy chủ cũ không trả số thì không hiện', viecGhepLuong(undefined) === null && viecGhepLuong(null) === null);
dat('4 việc ghép lương: còn 2 lượt (máy chủ đếm lượt)', viecGhepLuong(2).n === 2 && /Còn 2 lượt/.test(viecGhepLuong(2).text) && viecGhepLuong(0).n === 0);
const DS = danhSachViec({ dk: { items: [{ k: 'ca', ten: 'Đối soát ca', n: 0, ok: true }], xem: [] }, tmCon: 2 });
const gl = DS.nhom.flatMap((g) => g.items).find((x) => x.k === 'ghep_luong');
dat('4 việc ghép lương nằm trong danh sách, của Chủ, không chặn Chốt tiền', gl && gl.ai === 'chu' && !gl.chan && gl.cls === 'cho' && DS.con === 0, gl);
dat('4 không có tmCon: danh sách như cũ', !danhSachViec({ dk: { items: [], xem: [] } }).nhom.flatMap((g) => g.items).some((x) => x.k === 'ghep_luong'));

// ----- 5. câu xem trước khi THÊM khoản vào ca (ca tự mở lại)
let X = suaThangXem({ mo_lai: true, bu: [], lech_cu: { tien_mat: 0, chuyen_khoan: 0 }, lech_moi: { tien_mat: 50000, chuyen_khoan: 0 } }, 9);
dat('5 thêm khoản: nói rõ ca TỰ MỞ LẠI + số đổi, không nói ghi dòng bù', /TỰ MỞ LẠI/.test(X[0]) && /Tiền mặt/.test(X[1]) && !X.join(' ').includes('tự ghi'), X);
X = suaThangXem({ mo_lai: false, bu: [], lech_cu: { tien_mat: 0 }, lech_moi: { tien_mat: 0 } }, 9);
dat('5 sửa khoản đã có: câu cũ, không nói mở lại', !/MỞ LẠI/.test(X.join(' ')), X);
// ----- 6. tệp 287: dòng dựng lại (noLc, dòng ghi nợ TM của ca) giữ nơi · ai ghi · giờ của máy chủ để vẽ dòng dưới
{ const NOI = { noi: 'Ca Chiều 14/11', noi_ca: 202, ai: 'Chủ ghi (Chủ)', luc: '2026-11-14 17:48', sua_luc: null, luc_kieu: 'ghi' };
  const r6 = noLc({ items: [{ id: 'dn:83', col: 'no', book: 'chi', pm: 'tm', amount: 52000, ca_id: null, date: '2026-11-14', title: 'Nợ TM: A', ...NOI }] });
  dat('6 noLc giữ noi / noi_ca / ai / luc / luc_kieu', r6[0].noi === 'Ca Chiều 14/11' && r6[0].noi_ca === 202 && r6[0].ai === 'Chủ ghi (Chủ)' && r6[0].luc === '2026-11-14 17:48' && r6[0].luc_kieu === 'ghi', r6[0]);
  const rT = noLc({ items: [{ id: 'm:31:a#1', col: 'no', book: 'chi', pm: 'tm', amount: 555000, ca_id: 31, date: '2026-11-10', title: 'Khách mượn – Bàn 2', meta: 'x', ...NOI, noi: 'Ca Sáng 10/11', noi_ca: 31 }] });
  const H6 = nhomNo([{ id: 21, name: 'Bàn 2', amount: 555000, grp: 'khach', kind: 'muon', report_id: 31, date: '2026-11-10', closed_at: null }], rT);
  dat('6 dòng ghi nợ TM của ca (tm:) giữ nơi của dòng két', H6.khach[0].ghi && H6.khach[0].ghi.noi === 'Ca Sáng 10/11' && H6.khach[0].ghi.noi_ca === 31, H6.khach[0].ghi); }
// ----- 7. 08/12: Thu nợ nhiều khoản — chỉ khoản còn nợ, khách trước rồi nội bộ; ngày thu sớm nhất = ngày ghi nợ muộn nhất
{ const ds7 = [{ id: 3, name: 'B', amount: '50000', grp: 'khach', date: '2026-11-09', closed_at: null }, { id: 1, name: 'A', amount: 20000, date: '2026-11-02', closed_at: null },
    { id: 2, name: 'C', amount: 10000, grp: 'khach', date: '2026-11-03', closed_at: '2026-11-04 10:00:00' }, { id: 5, name: 'Kho', amount: 70000, grp: 'kho', date: '2026-11-05', closed_at: null },
    { id: 4, name: 'An', amount: 0, grp: 'khac', date: '2026-11-05', closed_at: null }];
  const T7 = thuNhieu(ds7);
  dat('7 khách: chỉ khoản còn nợ, xếp theo ngày, số thành số', T7.khach.map((d) => d.id).join() === '1,3' && T7.khach[1].amount === 50000, T7.khach);
  dat('7 nội bộ: bỏ khoản số 0', T7.noiBo.map((d) => d.id).join() === '5', T7.noiBo);
  dat('7 ngày thu từ ngày ghi nợ muộn nhất', thuNhieuTu(T7.khach) === '2026-11-09' && thuNhieuTu([]) === '' && thuNhieu(null).khach.length === 0); }
// ----- 8. 08/12: "dòng khác" bỏ dòng đã có ở chỗ khác (phiếu rút, lệch quỹ, Fabi chưa gắn, tiền ra của nợ kiểu cũ); giữ dòng không ghép được
{ const ds8 = [{ id: 68, name: 'Kho Tổng', amount: 925000, grp: 'kho', kind: 'muon', report_id: null, date: '2026-11-02', closed_at: null },
    { id: 84, name: 'Tiến', amount: 671000, grp: 'chu', kind: 'muon', report_id: null, date: '2026-11-12', closed_at: null },
    { id: 85, name: 'Bàn 9', amount: 30000, grp: 'khach', kind: 'muon', report_id: 77, date: '2026-11-12', closed_at: null }];
  const it = (id, src, book, amount, date, o = {}) => ({ id, src, col: o.col || 'no', book, pm: 'tm', amount, date, title: o.title || id, ca_id: o.ca || null });
  const H8 = nhomNo(ds8, noLc({ items: [it('w:9', 'withdrawal', 'chi', 38000000, '2026-11-19', { col: 'lc' }), it('lt:2026-11:tm', 'lech_thang', 'chi', 1838000, '2026-11-30', { col: 'lc' }),
    it('fn:205:tm', 'fabi_no', 'thu', 136000, '2026-11-14', { ca: 205 }), it('l:10', 'loan', 'chi', 925000, '2026-11-02', { title: 'Cho vay: Kho Tổng' }),
    it('l:11', 'loan', 'chi', 325000, '2026-11-02', { title: 'Cho vay: không có khoản nợ' }), it('m:45:a#1', 'move', 'chi', 671000, '2026-11-12', { ca: 45, title: 'Đơn ah tiến' }),
    it('m:46:b#1', 'move', 'chi', 30000, '2026-11-12', { ca: 46, title: 'Khách mượn – Bàn 9' }), it('dc:7:1', 'debt', 'thu', 50000, '2026-11-20', { ca: 9 })] }));
  dat('8 ẩn: phiếu rút, lệch quỹ, Fabi, cho vay cũ có khoản nợ, Thành nợ cũ có khoản nợ', H8.khacAn.map((x) => x.id).sort().join() === 'fn:205:tm,l:10,lt:2026-11:tm,m:45:a#1,w:9', H8.khacAn.map((x) => x.id));
  dat('8 giữ: cho vay không có khoản nợ, Khách mượn (nợ của ca) không ghép, thu nợ khoản tháng trước', H8.khac.map((x) => x.id).sort().join() === 'dc:7:1,l:11,m:46:b#1', H8.khac.map((x) => x.id));
  dat('8 khoản nợ vẫn nằm đúng chỗ ở nợ nội bộ', H8.noiBo.length === 2 && H8.khach.length === 1, H8.noiBo); }
{ // 9 (tệp 294, 08/12): nợ Kho tổng đóng bằng Bù trừ Quỹ kho — không phải "Đã thu" (không có tiền vào quán)
  const H9 = nhomNo([{ id: 91, grp: 'kho', name: 'Kho tổng', amount: 300000, closed_at: '2026-12-08 10:00', collect_kind: 'bu_tru' }], []);
  const d9 = H9.noiBo[0]?.items[0];
  dat('9 nợ Kho tổng bù trừ: trạng thái bu_tru, nhãn "Bù trừ Quỹ kho"', d9?.tt === 'bu_tru' && NO_TT.bu_tru === 'Bù trừ Quỹ kho', d9); }
console.log(`${ok} ĐẠT, ${bad} HỎNG`); process.exit(bad ? 1 : 0);
