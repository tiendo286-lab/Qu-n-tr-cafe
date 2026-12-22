// Bài thử hàm thuần của trang Hàng hoá theo phiếu IVT (đợt 1). Chạy: jsc -m kiem_tra/hang_ivt_tinh.mjs
import { buocCua, canhTraKho, daXem, dongCon, ghepPhieu, locPhieu, nhacBuCo, nnbCua, thangKhac, tongHop } from '../docs/js/hang_ivt_tinh.js';
let n = 0; const loi = [];
const eq = (a, b, t = '') => { n += 1; if (JSON.stringify(a) !== JSON.stringify(b)) loi.push(`ý ${n} ${t}: được ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`); };
const ln = (name, inv, rec, anh = 1, chk = rec) => ({ name, unit: 'Hộp', qty_invoice: inv, qty_received: rec, qty_checked: chk, photos: anh ? [{ id: 1 }] : [] });
const row = (id, cs, day, total, o = {}) => ({ id, doc_no: 'XNB0000' + id, branch_id: cs.length, branch_code: cs, work_date: '2026-11-' + day, total, state: 'da_nhan',
  received_at: '2026-11-' + day + 'T09:00:00', received_by: 'Nhân viên A', recon_at: '2026-11-' + day + 'T12:00:00', kt_at: '2026-11-' + day + 'T15:00:00', ivt_at: '2026-11-' + day + 'T16:00:00', n_unphoto: 0, lines: [ln('SỮA', 10, 10), ln('ĐƯỜNG', 4, 4)], ...o });
const NH = { rows: [
  row(1041, 'LHP', '03', 2150000),
  row(1047, 'ĐK', '05', 3400000, { ivt_at: null, lines: [ln('SỮA', 10, 8), ln('CÚC', 3, 0, 0), ln('CÀ PHÊ', 5, 5)] }),
  row(1052, 'HS', '09', 1800000, { state: 'dang_chuyen', received_at: null, received_by: null, recon_at: null, kt_at: null, lines: [ln('TRÀ', 4, null, 0, null)] }),
  row(1060, 'LL', '12', 2760000, { recon_at: null, kt_at: null, n_unphoto: 3, lines: [1, 2, 3, 4, 5, 6].map((i) => ln('M' + i, 1, 1)).concat([7, 8, 9].map((i) => ln('M' + i, 1, 1, 0))) }),
  row(1066, 'LHP', '14', 4120000, { recon_at: null, kt_at: null }),
  row(1071, 'LLB', '18', 1240000, { kt_at: null, split_to: 2071 }),
  { id: 2071, doc_no: null, branch_id: 3, branch_code: 'LLB', work_date: '2026-11-18', total: null, state: 'cho_hoa_don', split_from: 1071, lines: [ln('SỮA ĐẶC', null, 2)] },
  row(1075, 'LHP', '20', null, { doc_no: null, state: 'cho_hoa_don', kt_at: null }),
  row(1080, 'ĐK', '22', 2980000),
  row(1085, 'HS', '25', 3310000),
] };
const t = (id, total, o = {}) => ({ id, total, cu: false, tach: false, ly_do: null, thieu: 0, tick: false, tra: null, ...o });
const TT = { can_tick: true, rows: [
  t(1041, 2150000, { tra: { trang_thai: 'xong', ngay: '2026-11-30' } }), t(1047, 3400000, { thieu: 2, ly_do: 'Chưa tích Đã nhập kho IVT' }), t(1052, 1800000, { ly_do: 'Chưa nhận hàng' }),
  t(1060, 2760000, { ly_do: 'Quản lý chưa đối soát' }), t(1066, 4120000, { ly_do: 'Quản lý chưa đối soát' }), t(1071, 1240000, { ly_do: 'Kế toán chưa đối soát' }),
  t(2071, null, { tach: true, ly_do: 'Chưa có hoá đơn kho' }), t(1075, null, { ly_do: 'Chưa có hoá đơn kho' }), t(1080, 2980000, { tick: true }), t(1085, 3310000),
] };
eq(nnbCua('XNB00001106'), 'NNB00001106'); eq(nnbCua(''), ''); eq(nnbCua(null), ''); eq(nnbCua('HD-12'), '');
const P = ghepPhieu(NH, TT); const by = (id) => P.find((p) => p.id === id);
eq(P.length, 9, 'phiếu tách không thành dòng');
eq(by(1041).o.hang.kieu, 'ok'); eq(by(1041).daTra, true); eq(by(1041).cho, null); eq(by(1041).nnb, 'NNB00001041'); eq(by(1041).o.tra.kieu, 'ok');
eq(by(1047).o.hang.chu, 'Thiếu 2 món'); eq(by(1047).cho.ai, 'Kho tổng'); eq(by(1047).traDuoc, false, 'tệp 319: còn thiếu → chưa nhập IVT → chưa trả được');
eq(by(1052).o.hang.kieu, 'off'); eq(by(1052).cho.ai, 'Nhân viên HS'); eq(by(1052).o.anh.kieu, 'off'); eq(by(1052).nhan.length, 0);
eq(by(1060).o.anh.chu, '6/9'); eq(by(1060).o.anh.kieu, 'warn'); eq(by(1060).cho.viec.startsWith('chụp bù ảnh'), true); eq(by(1060).cho.ai, 'Nhân viên LL');
eq(by(1066).cho.ai, 'Quản lý LHP'); eq(by(1066).o.ql.kieu, 'warn');
eq(by(1071).thua.length, 1); eq(by(1071).thua[0].coPhieu, false); eq(by(1071).cho.ai, 'Kế toán'); eq(by(1071).o.hang.kieu, 'warn');
const kp = by(1075); eq(kp.xnb, ''); eq(kp.nnb, ''); eq(kp.tien, null); eq(kp.cho.ai, 'Kế toán'); eq(kp.cho.viec.startsWith('ghép phiếu IVT'), true); eq(kp.traDuoc, false);
eq(by(1080).traDuoc, true); eq(by(1080).cho, null); eq(by(1080).o.tra.chu, 'Đã tích'); eq(by(1085).o.tra.chu, 'Chưa trả');
eq(by(1041).mon.length, 2); eq(by(1047).mon[1].coAnh, false); eq(by(1047).mon[0].kieu, 'warn'); eq(by(1041).nhan[0].ai, 'Nhân viên A');
eq(by(1041).o.ivt, { kieu: 'ok', chu: 'Đã nhập 03/11' }); eq(by(1080).o.ivt.kieu, 'ok');
eq(P[0].id, 1085, 'ngày mới nhất trước');
const T = tongHop(P);
eq(T.tong.so, 8, 'không đếm phiếu chưa có phiếu kho');
eq(T.tong.tien, 2150000 + 3400000 + 1800000 + 2760000 + 4120000 + 1240000 + 2980000 + 3310000);
eq(T.daTra.so, 1); eq(T.daTra.tien, 2150000); eq(T.traDuoc.so, 2); eq(T.traDuoc.tien, 2980000 + 3310000); eq(T.vuong.so, 6);
eq(T.traDuoc.so + T.vuong.so + T.daTra.so, 9);
eq(locPhieu(P, 'vuong').length, 6); eq(locPhieu(P, 'vuong').every((p) => p.cho), true); eq(locPhieu(P, 'tra').length, 2); eq(locPhieu(P, 'all').length, 9); eq(locPhieu(P, 'la').length, 9);
// phiếu chờ kế toán nhận tiền: còn vướng, chờ Kế toán
const P2 = ghepPhieu({ rows: [row(1, 'LHP', '01', 100)] }, { rows: [t(1, 100, { tra: { trang_thai: 'cho' } })] });
eq(P2[0].daTra, false); eq(P2[0].traDuoc, false); eq(P2[0].cho.ai, 'Kế toán'); eq(P2[0].o.tra.kieu, 'warn');
// phiếu cũ nhập bù
const P3 = ghepPhieu({ rows: [row(2, 'LHP', '02', 500, { received_at: null, recon_at: null, kt_at: null, state: 'da_nhan', cu_at: '2026-12-08' })] }, { rows: [t(2, 500, { cu: true })] });
eq(P3[0].cu, true); eq(P3[0].cho, null); eq(P3[0].o.hang.kieu, 'ok'); eq(P3[0].o.ql.kieu, 'ok'); eq(P3[0].traDuoc, true);
// lệch quyền giữa hai hàm, dữ liệu trống
eq(ghepPhieu({ rows: [] }, { rows: [] }).length, 0); eq(ghepPhieu(null, null).length, 0); eq(ghepPhieu(undefined, { rows: null }).length, 0);
const P4 = ghepPhieu({ rows: [] }, { rows: [{ id: 7, doc_no: 'XNB7', code: 'HS', branch_id: 2, work_date: '2026-11-02', total: 100, ly_do: null, tick: false, tra: null }] });
eq(P4.length, 1); eq(P4[0].cs, 'HS'); eq(P4[0].o.hang.chu, '—'); eq(P4[0].tien, 100); eq(P4[0].mon.length, 0);
const P5 = ghepPhieu({ rows: [row(8, 'HS', '03', 900)] }, { rows: [] });
eq(P5.length, 1); eq(P5[0].traDuoc, false); eq(P5[0].o.tra.chu, '—'); eq(P5[0].tien, 900);
// máy chủ trả số ảnh của món là MỘT CON SỐ (không phải danh sách)
// (rà soát 19/12: phiếu quản lý chưa xác nhận — nhân viên còn chụp bù được; đã xác nhận thì chờ kế toán, xem ý rs19 ở cuối)
const P6 = ghepPhieu({ rows: [row(9, 'HS', '04', 100, { recon_at: null, kt_at: null, ivt_at: null, n_unphoto: undefined, lines: [{ name: 'A', unit: 'Hộp', qty_invoice: 2, qty_received: 2, qty_checked: 2, photos: 2 }, { name: 'B', unit: 'Hộp', qty_invoice: 1, qty_received: 1, qty_checked: 1, photos: 0 }] })] }, { rows: [t(9, 100)] });
eq(P6[0].mon[0].coAnh, true, 'ảnh là số'); eq(P6[0].mon[1].coAnh, false); eq(P6[0].o.anh.chu, '1/2'); eq(P6[0].cho.viec, 'chụp bù ảnh 1 món');
const T0 = tongHop([]); eq(T0.tong, { so: 0, tien: 0 }); eq(T0.vuong, { so: 0, tien: 0 });
// phiếu tách mà phiếu gốc không có trong danh sách: vẫn hiện một dòng
eq(ghepPhieu({ rows: [NH.rows[6]] }, { rows: [] }).length, 1);
// ---- Bước 5: kế toán tích "Đã nhập kho IVT" trên web (anh Tiến 17/12: bỏ tiện ích Chrome, kế toán tự làm) ----
{ const g = (o, tt = {}) => ghepPhieu({ rows: [row(1501, 'LHP', '06', 100, o)] }, { rows: [t(1501, 100, tt)] })[0];
  const A = g({ ivt_at: null });
  eq(A.o.ivt, { kieu: 'warn', chu: 'Chờ nhập' }); eq(A.choNhap, true); eq(A.cho.ai, 'Kế toán'); eq(/Nhập kho phiếu NNB00001501/.test(A.cho.viec), true, A.cho.viec);
  eq(A.traDuoc, false, 'tệp 319: chưa nhập kho IVT thì chưa trả được');
  const B = g({ ivt_at: '2026-11-07T08:00:00', ivt_by: 'Kế toán X' }); eq(B.o.ivt, { kieu: 'ok', chu: 'Đã nhập 07/11' }); eq(B.choNhap, false); eq(B.cho, null); eq(B.ct.ivtAi, 'Kế toán X');
  const C = g({ ivt_at: null, kt_at: null }); eq(C.o.ivt, { kieu: 'mute', chu: 'Chưa' }); eq(C.choNhap, false);
  const D = g({ ivt_at: null, lines: [ln('SỮA', 12, 10)] }, { thieu: 1 }); eq(D.o.ivt, { kieu: 'warn', chu: 'Chờ hàng thiếu' }); eq(D.choNhap, false); eq(D.cho.ai, 'Kho tổng');
  eq(buocCua(D).buoc[4].chu, 'Chờ hàng thiếu');
  const E = g({ ivt_at: null, doc_no: null, state: 'cho_hoa_don' }); eq(E.o.ivt.chu, 'Chưa có phiếu IVT');
  eq(locPhieu([A, B, C, D], 'chonhap').map((p) => p.o.ivt.chu), ['Chờ nhập'], 'lọc Chờ nhập kho IVT');
  // phiếu cũ, nhập bù: cũng phải tích như phiếu thường (anh Tiến 17/12) — không cần nhận / soát, chỉ thêm bước 5
  const G = ghepPhieu({ rows: [row(1502, 'LHP', '02', 500, { received_at: null, recon_at: null, kt_at: null, ivt_at: null, cu_at: '2026-12-08' })] }, { rows: [t(1502, 500, { cu: true })] })[0];
  eq(G.o.ivt, { kieu: 'warn', chu: 'Chờ nhập' }, 'phiếu cũ'); eq(G.choNhap, true); eq(G.cho.ai, 'Kế toán'); eq(G.o.ql.chu, 'Không cần'); eq(buocCua(G).dang, 4, 'phiếu cũ đang ở bước 5');
  const G2 = ghepPhieu({ rows: [row(1503, 'LHP', '02', 500, { received_at: null, recon_at: null, kt_at: null, ivt_at: '2026-12-09T08:00:00', cu_at: '2026-12-08' })] }, { rows: [t(1503, 500, { cu: true })] })[0];
  eq(G2.o.ivt.chu, 'Đã nhập 09/12'); eq(G2.cho, null); }
// ---- 6 bước: giao thiếu / thừa vẫn cho sang bước 3 để quản lý soát luôn (anh Tiến 17/12) ----
{ const mk = (id, lines, th = 0, o = {}) => ghepPhieu({ rows: [row(id, 'LHP', '05', 100, { recon_at: null, kt_at: null, lines, ...o })] }, { rows: [t(id, 100, { thieu: th })] })[0];
  const A = buocCua(mk(1201, [ln('SỮA', 10, 8), ln('ĐƯỜNG', 4, 4)], 1));
  eq(A.dang, 2, 'thiếu còn chờ kho: đang ở bước 3'); eq(A.buoc[1].xong, true); eq(A.buoc[1].kieu, 'warn'); eq(/chờ kho mang sang/.test(A.buoc[1].chu), true, A.buoc[1].chu);
  const B = buocCua(mk(1202, [ln('CAM', 5, 7), ln('ĐƯỜNG', 4, 4)]));
  eq(B.dang, 2, 'giao thừa: đang ở bước 3'); eq(B.buoc[1].xong, true); eq(B.buoc[1].kieu, 'warn');
  const C = buocCua(mk(1203, [ln('SỮA', 10, 10), ln('ĐƯỜNG', 4, 4, 0)], 0, { n_unphoto: 1 }));
  eq(C.dang, 1, 'thiếu ảnh: vẫn ở bước 2'); eq(C.buoc[1].xong, false);
  const D = buocCua(mk(1204, [ln('TRÀ', 4, null, 0, null)], 0, { state: 'dang_chuyen', received_at: null }));
  eq(D.dang, 1, 'chưa nhận: ở bước 2');
  const E2 = buocCua(mk(1205, [ln('SỮA', 10, 10), ln('ĐƯỜNG', 4, 4)]));
  eq(E2.dang, 2); eq(E2.buoc[1].kieu, 'ok'); }
// ---- Bước 4 kế toán thấy 3 số (anh Tiến 17/12): số cuối = kế toán chọn ?? quản lý thấy ?? nhân viên ghi ----
{ const mk = (lines) => ghepPhieu({ rows: [row(1301, 'LHP', '05', 100, { lines })] }, { rows: [t(1301, 100)] })[0];
  const P = mk([{ ...ln('CHANH', 3, 3, 1, 3), check_note: 'Kế toán chốt: ảnh 2 thấy đủ', ql_qty: 2.5, ql_note: 'cân 2,5', kt_qty: 3, kt_note: 'ảnh 2 thấy đủ' }, ln('SỮA', 12, 10, 1, 10)]);   // tệp 318: số cuối ở qty_checked, số quản lý giữ ở ql_qty
  const ch = P.mon.find((m) => m.ten === 'CHANH');
  eq(ch.nv, 3); eq(ch.ql, 2.5); eq(ch.kt, 3, 'số kế toán chọn'); eq(ch.ktGhi, 'ảnh 2 thấy đủ'); eq(ch.qlGhi, 'cân 2,5');
  eq(P.mon.find((m) => m.ten === 'SỮA').kt, null, 'kế toán chưa chọn thì null');
  const B = buocCua(P); eq(/^Thiếu 1 món/.test(B.buoc[1].chu), true, 'kế toán chốt chanh 3 = đủ: chỉ còn sữa thiếu — ' + B.buoc[1].chu);
  const P2 = mk([{ ...ln('CHANH', 3, 3, 1, 2.5), check_note: 'cân 2,5' }, ln('SỮA', 12, 10, 1, 10)]);
  eq(/^Thiếu 2 món/.test(buocCua(P2).buoc[1].chu), true, 'chưa có số kế toán: theo số quản lý'); }
// ---- Dòng con dưới phiếu: Hàng thiếu / Hàng thừa (anh Tiến 17/12: "tách thêm 1 hàng bên dưới nếu xảy ra 1 trong 2 trường hợp") ----
{ const mk = (o, tt = {}, ex = []) => ghepPhieu({ rows: [row(1401, 'LHP', '05', 100, o), ...ex] }, { rows: [t(1401, 100, tt)] }).find((p) => p.id === 1401);
  // 1. nhân viên vừa nhận thiếu / thừa, quản lý chưa soát → đã có dòng con, số theo nhân viên
  const A = dongCon(mk({ recon_at: null, kt_at: null, lines: [ln('SỮA', 12, 10), ln('CAM', 5, 7), ln('ĐƯỜNG', 4, 4)] }));
  eq(A.map((x) => x.k), ['thieu', 'thua'], 'hai dòng con: thiếu trước, thừa sau');
  eq(A[0].mon, [{ ten: 'SỮA', dv: 'Hộp', so: 2 }]); eq(A[1].mon, [{ ten: 'CAM', dv: 'Hộp', so: 2, ngoai: false }]);
  eq(A[0].nguon, 'theo nhân viên ghi, chờ quản lý soát'); eq(A[0].dang, 0); eq(A[0].cho.ai, 'Kho tổng'); eq(/SỮA 2 Hộp/.test(A[0].cho.viec), true, A[0].cho.viec);
  eq(A[0].buoc.map((b) => b.ten), ['Kho mang sang', 'Nhận + ảnh', 'Quản lý xác nhận', 'Kế toán chốt']);
  eq(A[1].buoc.map((b) => b.ten), ['Kho làm phiếu IVT', 'Kế toán ghép', 'Nhập kho IVT', 'Trả kho']); eq(A[1].cho.ai, 'Kho tổng');
  // 2. kế toán chốt cam 6 → thừa 1; nguồn "kế toán chốt"
  const B = dongCon(mk({ lines: [ln('SỮA', 12, 10), { ...ln('CAM', 5, 7, 1, 6), ql_qty: 7, kt_qty: 6 }] }, { thieu: 1 }));
  eq(B[1].mon[0].so, 1, 'thừa theo số kế toán chốt'); eq(B[1].nguon, 'kế toán đã chốt'); eq(B[0].dang, 0, 'còn nợ kho: đang ở Kho mang sang');
  // 3. chưa nhận, hoặc đủ hàng → không có dòng con
  eq(dongCon(mk({ state: 'dang_chuyen', received_at: null, recon_at: null, kt_at: null, lines: [ln('SỮA', 12, null, 0, null)] })), [], 'chưa nhận');
  eq(dongCon(mk({})), [], 'đủ hàng');
  // 4. kho đã giao bù xong (quản lý đã soát, không còn nợ) → dòng thiếu xong hết
  const C = dongCon(mk({ lines: [ln('SỮA', 12, 10)], n_fu_done: 1 }, { thieu: 0 }));
  eq(C[0].dang, 4, 'thiếu đã xử lý: xong cả 4 bước (tệp 322)'); eq(C[0].cho, null);
  // 5. phần thừa đã có phiếu IVT (phiếu con có số phiếu) → 2 bước đầu xong, chờ Nhập kho IVT
  const D = dongCon(mk({ kt_at: null, split_to: 1402, lines: [ln('CAM', 5, 7)] }, {}, [{ id: 1402, doc_no: 'XNB00001402', branch_id: 3, branch_code: 'LHP', work_date: '2026-11-05', state: 'da_nhan', split_from: 1401, lines: [ln('CAM', 2, 2)] }]));
  eq(D[0].k, 'thua'); eq(D[0].dang, 2, 'đã có phiếu thừa: đang ở Nhập kho IVT'); eq(D[0].cho.ai, 'Kế toán'); eq(/Nhập kho phiếu NNB00001402/.test(D[0].cho.viec), true, D[0].cho.viec);
  // 6. phần thừa đã có phiếu và kế toán đã tích Đã nhập kho IVT cho phiếu thừa → 3 bước xong, chờ trả kho
  const F = dongCon(mk({ kt_at: null, split_to: 1402, lines: [ln('CAM', 5, 7)] }, {}, [{ id: 1402, doc_no: 'XNB00001402', branch_id: 3, branch_code: 'LHP', work_date: '2026-11-05', state: 'da_nhan', split_from: 1401, ivt_at: '2026-11-06T09:00:00', lines: [ln('CAM', 2, 2)] }]));
  eq(F[0].dang, 3, 'phiếu thừa đã nhập kho IVT'); eq(F[0].cho, null); }
// ---- Đợt 2 + 3 (tệp 318–319): ba số khi kế toán chọn khác, chờ ai, Việc của tôi, trả được phải đã nhập kho IVT ----
{ const g = (o = {}, tt = {}) => ghepPhieu({ rows: [row(1601, 'LHP', '07', 100, o)] }, { rows: [t(1601, 100, tt)] })[0];
  const K = g({ lines: [{ ...ln('CAM', 5, 7, 1, 5), check_note: 'Kế toán chốt: ảnh thấy 5', ql_qty: 7, ql_note: 'đếm 7', kt_qty: 5, kt_note: 'ảnh thấy 5' }] });
  const m = K.mon[0]; eq([m.nv, m.ql, m.kt, m.qlGhi, m.ktGhi], [7, 7, 5, 'đếm 7', 'ảnh thấy 5'], 'ba số khi kế toán chọn khác');
  const K2 = g({ lines: [{ ...ln('CAM', 5, 7, 1, 6), check_note: 'cân lại' }] }); eq([K2.mon[0].ql, K2.mon[0].kt, K2.mon[0].qlGhi], [6, null, 'cân lại'], 'kế toán chưa chọn: số quản lý = số chính thức');
  const CHUA = { state: 'dang_chuyen', received_at: null, recon_at: null, kt_at: null, ivt_at: null };
  eq(g(CHUA).choAi, 'nv', 'chưa nhận → nhân viên');
  eq(g({ recon_at: null, kt_at: null, ivt_at: null }).choAi, 'ql', 'chờ quản lý soát');
  eq(g({ kt_at: null, ivt_at: null }).choAi, 'kt', 'chờ kế toán soát');
  eq(g({ ivt_at: null, lines: [ln('SỮA', 12, 10)], thieu: [{ id: 1, name: 'SỮA', unit: 'Hộp', qty: 2, got: 0, cho_ql: 0 }] }, { thieu: 1 }).choAi, 'kho', 'còn thiếu chờ kho');
  eq(g({ ivt_at: null }).choAi, 'kt', 'chờ tích Đã nhập kho IVT');
  eq(g({}).choAi, 'chu', 'đủ bước + đã nhập IVT → Chủ trả'); eq(g({}, { tick: true }).choAi, 'chu', 'Chủ đã tích, chưa trả');
  eq(g({}, { tra: { trang_thai: 'cho' } }).choAi, 'kt', 'chờ kế toán nhận tiền'); eq(g({}, { tra: { trang_thai: 'xong' } }).choAi, null, 'đã trả xong');
  eq(g({ ivt_at: null }).traDuoc, false, 'đủ bước chưa nhập IVT: chưa trả được (kể cả máy chủ chưa ghi lý do)'); eq(g({}).traDuoc, true);
  const L = [g({ recon_at: null, kt_at: null, ivt_at: null }), g({ kt_at: null, ivt_at: null }), g({ ivt_at: null }), g({}), g(CHUA)];
  eq(['kt', 'ql', 'qlt', 'chu', 'nv'].map((v) => locPhieu(L, 'toi', v).length), [2, 1, 1, 1, 0], 'Việc của tôi theo vai');
  eq(g({ ivt_at: '2026-12-18T08:00:00', ivt_by: null, ivt_tu_dong: true }).ivtTuDong, true, 'tự coi đã nhập lúc lên web'); eq(g({}).ivtTuDong, false);
  const th = (F, o = {}) => dongCon(g({ ivt_at: null, lines: [ln('SỮA', 12, 10)], thieu: F, ...o }, { thieu: F.length }))[0];
  const T1 = th([{ id: 1, name: 'SỮA', unit: 'Hộp', qty: 2, got: 0, cho_ql: 0 }]); eq([T1.dang, T1.cho && T1.cho.ai], [0, 'Kho tổng'], 'kho chưa mang');
  const T2 = th([{ id: 1, name: 'SỮA', unit: 'Hộp', qty: 2, got: 1, cho_ql: 1 }]); eq([T2.dang, T2.cho && T2.cho.ai, /SỮA 1 Hộp/.test(T2.cho && T2.cho.viec)], [0, 'Kho tổng', true], 'kho mới mang 1/2: còn nợ 1');
  const T3 = th([{ id: 1, name: 'SỮA', unit: 'Hộp', qty: 2, got: 2, cho_ql: 1 }]); eq([T3.dang, T3.cho && T3.cho.ai], [2, 'Quản lý LHP'], 'đã nhận đủ, chờ quản lý xác nhận');
  const T4 = th([], { n_fu_done: 1 }); eq([T4.dang, T4.buoc.length, T4.cho], [4, 4, null], 'hết nợ → xong (4 bước)');
  // tệp 322: kế toán chốt số hàng giao bù — dòng Hàng thiếu 4 bước, chờ kế toán vào "Việc của tôi"
  eq(T1.buoc.map((b) => b.ten), ['Kho mang sang', 'Nhận + ảnh', 'Quản lý xác nhận', 'Kế toán chốt'], 'Hàng thiếu: 4 bước');
  const T5 = th([{ id: 1, name: 'SỮA', unit: 'Hộp', qty: 2, got: 2, cho_ql: 0, cho_kt: 1 }]); eq([T5.dang, T5.cho && T5.cho.ai, /chốt số hàng giao bù/.test(T5.cho && T5.cho.viec)], [3, 'Kế toán', true], 'quản lý đã xác nhận, chờ kế toán chốt');
  const T6 = th([{ id: 1, name: 'SỮA', unit: 'Hộp', qty: 2, got: 2, cho_ql: 1, cho_kt: 1 }]); eq([T6.dang, T6.cho && T6.cho.ai], [2, 'Quản lý LHP'], 'còn lần chờ quản lý: quản lý trước');
  const gT = (F) => g({ ivt_at: null, lines: [ln('SỮA', 12, 10)], thieu: F }, { thieu: 1 });
  const P5 = gT([{ id: 1, name: 'SỮA', unit: 'Hộp', qty: 2, got: 2, cho_ql: 0, cho_kt: 1 }]); eq([P5.choAi, P5.cho && P5.cho.ai, /chốt số hàng giao bù/.test(P5.cho && P5.cho.viec)], ['kt', 'Kế toán', true], 'phiếu chờ kế toán chốt giao bù → Việc của tôi (kế toán)');
  const P6 = gT([{ id: 1, name: 'SỮA', unit: 'Hộp', qty: 2, got: 2, cho_ql: 1, cho_kt: 0 }]); eq([P6.choAi, P6.cho && P6.cho.ai], ['ql', 'Quản lý LHP'], 'phiếu chờ quản lý xác nhận giao bù → Việc của tôi (quản lý)');
  const P7 = gT([{ id: 1, name: 'SỮA', unit: 'Hộp', qty: 2, got: 1, cho_ql: 1, cho_kt: 0 }]); eq([P7.choAi, P7.cho && P7.cho.ai], ['kho', 'Kho tổng'], 'kho còn nợ → vẫn chờ kho');
  // rà soát 322: chữ bước ② theo đúng người đang chờ (không ghi "chờ kho mang sang" khi kho đã mang đủ)
  const c2 = (p) => buocCua(p).buoc[1].chu;
  eq([/chờ kế toán chốt hàng bù/.test(c2(P5)), /mang sang/.test(c2(P5))], [true, false], 'bước ②: chờ kế toán chốt hàng bù');
  eq([/chờ quản lý xác nhận hàng bù/.test(c2(P6)), /mang sang/.test(c2(P6))], [true, false], 'bước ②: chờ quản lý xác nhận hàng bù');
  eq(/chờ kho mang sang/.test(c2(P7)), true, 'bước ②: kho còn nợ → chờ kho mang sang');
  // rà soát 322 (c): nhân viên ghi nhiều hơn quản lý thấy → kế toán quyết trước (số kế toán chốt quyết kho còn nợ bao nhiêu)
  const itK = (nv, ql, o = {}) => ({ id: 11, nv, ql, ql_at: '2026-12-18 09:00:00', kt: null, kt_at: null, ...o });
  const F7 = [{ id: 1, name: 'SỮA', unit: 'Hộp', qty: 2, got: 1.5, cho_ql: 0, cho_kt: 1, items: [itK(2, 1.5)] }];
  const T7 = th(F7); eq([T7.dang, T7.cho && T7.cho.ai], [3, 'Kế toán'], 'NV ghi 2 > QL thấy 1,5, kho còn nợ theo số QL: kế toán quyết trước');
  const P8 = gT(F7); eq([P8.choAi, P8.cho && P8.cho.ai], ['kt', 'Kế toán'], '… phiếu vào Việc của tôi (kế toán)');
  const T8 = th([{ id: 1, name: 'SỮA', unit: 'Hộp', qty: 2, got: 1, cho_ql: 0, cho_kt: 1, items: [itK(1, 1)] }]); eq([T8.dang, T8.cho && T8.cho.ai], [0, 'Kho tổng'], 'NV và QL cùng số, kho còn nợ → vẫn chờ kho');
  // (d) không còn lần nào chờ kế toán thì không ghi "chờ Kế toán"
  const T9 = th([{ id: 1, name: 'SỮA', unit: 'Hộp', qty: 2, got: 2, cho_ql: 0, cho_kt: 0, items: [itK(2, 2, { kt: 2, kt_at: '2026-12-18 10:00:00' })] }]);
  eq([T9.dang, T9.cho && T9.cho.ai], [0, 'Kho tổng'], 'không có lần chờ kế toán → không ghi chờ Kế toán');
  // (c) chữ việc chính đếm đúng số món kho còn nợ (không đếm món đã đủ hàng, đang chờ kế toán)
  const P9 = g({ ivt_at: null, lines: [ln('SỮA', 12, 10), ln('CAM', 5, 3)], thieu: [
    { id: 1, name: 'SỮA', unit: 'Hộp', qty: 2, got: 0, cho_ql: 0, cho_kt: 0, items: [] },
    { id: 2, name: 'CAM', unit: 'Hộp', qty: 2, got: 2, cho_ql: 0, cho_kt: 1, items: [itK(2, 2)] }] }, { thieu: 2 });
  eq([P9.cho && P9.cho.ai, P9.cho && P9.cho.viec], ['Kho tổng', 'mang sang 1 món còn thiếu'], 'việc chính: mang sang 1 món (món kia đủ hàng, chờ kế toán)'); }
// trả kho bằng Bù trừ (tệp 319: trang mới thay thẻ Thanh toán kho) → chữ "Đã bù trừ", trả tiền mặt → "Đã trả"
{ const tr = (loai) => ghepPhieu({ rows: [row(31, 'LHP', '05', 100)] }, { rows: [t(31, 100, { tick: true, tra: { trang_thai: 'xong', loai } })] })[0].o.tra.chu;
  eq(tr('bu_tru'), 'Đã bù trừ', 'bù trừ'); eq(tr('tra_kho'), 'Đã trả', 'trả kho'); }
// rà soát 18/12: phiếu hàng thừa (tách, tệp 211) đã ghép phiếu kho = một phiếu IVT riêng → dòng riêng: kế toán tích Đã nhập kho IVT (không cần soát), Chủ tích trả, tiền vào tổng
{ const goc = row(1501, 'LHP', '06', 500, { lines: [ln('CAM', 5, 7)], split_to: 2501 });
  const tach = (o = {}) => ({ id: 2501, doc_no: 'XNB00002501', branch_id: 3, branch_code: 'LHP', work_date: '2026-11-06', total: 40, state: 'da_nhan', split_from: 1501,
    received_at: '2026-11-06T09:00:00', received_by: 'Nhân viên A', recon_at: '2026-11-06T12:00:00', kt_at: null, ivt_at: null, n_unphoto: 0, lines: [ln('CAM', 2, 2)], ...o });
  const g = (o, tt = {}, ttg = {}) => ghepPhieu({ rows: [goc, tach(o)] }, { rows: [t(1501, 500, ttg), t(2501, 40, { tach: true, ...tt })] });
  const P1 = g({}, { ly_do: 'Chưa tích Đã nhập kho IVT' }); const c1 = P1.find((p) => p.id === 2501); const g1 = P1.find((p) => p.id === 1501);
  eq(P1.length, 2, 'phiếu tách đã ghép phiếu kho thành dòng riêng'); eq(!!c1 && c1.tach, true, 'dòng tách có dấu tach');
  eq(c1 && [c1.o.kt.kieu, c1.o.kt.chu], ['ok', 'Không cần'], 'phiếu tách không qua kế toán soát');
  eq(c1 && c1.choNhap, true, 'phiếu tách chờ kế toán tích Đã nhập kho IVT');
  eq(c1 && c1.cho && [c1.cho.ai, /Nhập kho phiếu NNB00002501/.test(c1.cho.viec)], ['Kế toán', true], c1 && c1.cho && c1.cho.viec);
  eq(c1 && c1.choAi, 'kt'); eq(locPhieu(P1, 'chonhap', 'kt').map((p) => p.id), [2501], 'lọc Chờ nhập kho IVT có phiếu tách');
  eq(c1 && buocCua(c1).dang, 4, 'phiếu tách đứng ở bước 5 Nhập kho IVT');
  eq(tongHop(P1).tong, { so: 2, tien: 540 }, 'tiền phiếu tách vào tổng');
  eq(g1.thua.length, 1, 'phiếu gốc vẫn biết phần thừa'); eq(g1.thua[0].coPhieu, true);
  const P2 = g({ ivt_at: '2026-11-07T08:00:00' }); const c2 = P2.find((p) => p.id === 2501);
  eq(c2 && [c2.traDuoc, c2.choAi], [true, 'chu'], 'đã nhập kho IVT → Chủ trả được');
  const d2 = dongCon(P2.find((p) => p.id === 1501)).find((x) => x.k === 'thua'); eq([d2.dang, d2.cho], [3, null], 'dòng con thừa: chờ trả kho');
  const P3 = g({ ivt_at: '2026-11-07T08:00:00' }, { tick: true, tra: { trang_thai: 'xong', loai: 'tra_kho' } }); const c3 = P3.find((p) => p.id === 2501);
  eq(c3 && c3.daTra, true); const d3 = dongCon(P3.find((p) => p.id === 1501)).find((x) => x.k === 'thua');
  eq([d3.dang, d3.buoc[3].xong], [4, true], 'phiếu tách đã trả → dòng con thừa xong cả bước Trả kho');
  const P4 = ghepPhieu({ rows: [tach({ ivt_at: null })] }, { rows: [t(2501, 40, { tach: true })] });   // phiếu gốc ở tháng khác
  eq(P4.length === 1 && [P4[0].choNhap, P4[0].cho.ai], [true, 'Kế toán'], 'phiếu tách đứng một mình (gốc ở tháng khác) vẫn chờ kế toán tích, không chờ soát'); }
// tệp 324 (anh Tiến 18/12 tối "Sửa cả 4 chỗ"): hàng thừa trừ phần đã ghi là hàng giao bù (bu_link); nhắc "có thể là hàng giao bù" (bu_co);
// Việc của tôi đếm cả việc xác nhận / chốt hàng bù khi phiếu còn món kho nợ
{ const g = (o = {}, tt = {}) => ghepPhieu({ rows: [row(1701, 'LHP', '18', 100, o)] }, { rows: [t(1701, 100, tt)] })[0];
  const sua = (rec, chk, x = {}) => ({ ...ln('SỮA', 12, rec, 1, chk), ...x });
  // 1. chưa soát, sữa thừa 2 trùng món kho nợ (bu_co 2) → dòng Hàng thừa chờ quản lý xem có phải hàng giao bù, không giục Kho tổng
  const A = g({ recon_at: null, kt_at: null, ivt_at: null, lines: [sua(14, null, { bu_co: 2, bu_link: 0 })] });
  const dA = dongCon(A).find((x) => x.k === 'thua');
  eq(dA && dA.cho && dA.cho.ai, 'Quản lý LHP', 'có thể là hàng giao bù → chờ quản lý, không phải Kho tổng');
  eq(!!(dA && /hàng kho giao bù/.test(dA.cho.viec) && /SỮA 2 Hộp/.test(dA.cho.viec)), true, dA && dA.cho && dA.cho.viec);
  eq(dA && dA.mon[0].coThe, 2, 'món ghi số có thể là hàng bù');
  eq(/có thể là hàng giao bù/.test(buocCua(A).buoc[1].chu), true, 'bước ② nhắc có thể là hàng giao bù: ' + buocCua(A).buoc[1].chu);
  // 2. quản lý đã ghi 2 là hàng giao bù (bu_link 2) → hết hàng thừa: không còn dòng Hàng thừa, bước ② không ghi "Thừa"
  const B = g({ kt_at: null, ivt_at: null, lines: [sua(14, 14, { bu_link: 2, bu_co: 0 })] });
  eq(dongCon(B).filter((x) => x.k === 'thua').length, 0, 'ghi 2 là hàng bù → không còn dòng Hàng thừa');
  eq(/Thừa/.test(buocCua(B).buoc[1].chu), false, 'bước ② không ghi Thừa: ' + buocCua(B).buoc[1].chu);
  eq([B.mon[0].ghi, B.mon[0].bu], ['Khớp', 2], 'món: thừa 2 mà ghi 2 là hàng bù → khớp');
  // 3. thừa 3, ghi 2 là hàng bù → còn thừa 1 thật → Kho tổng làm phiếu cho 1
  const C = g({ kt_at: null, ivt_at: null, lines: [sua(15, 15, { bu_link: 2, bu_co: 0 })] });
  const dC = dongCon(C).find((x) => x.k === 'thua');
  eq([dC && dC.mon[0].so, dC && dC.cho && dC.cho.ai, C.mon[0].ghi], [1, 'Kho tổng', 'Thừa 1'], 'còn thừa 1 thật → kho làm phiếu cho 1');
  // 4. Việc của tôi: phiếu cũ còn món kho nợ (chờ Kho tổng) mà có lần nhận bù chờ quản lý → vào Việc của tôi của quản lý; chờ kế toán chốt → của kế toán
  const F1 = [{ id: 1, name: 'SỮA', unit: 'Hộp', qty: 2, got: 0, cho_ql: 0, cho_kt: 0, items: [] }, { id: 2, name: 'ĐƯỜNG', unit: 'Kg', qty: 1, got: 1, cho_ql: 1, cho_kt: 0, items: [] }];
  const L2 = [ln('SỮA', 12, 10), { ...ln('ĐƯỜNG', 6, 5), unit: 'Kg' }];
  const D = g({ ivt_at: null, lines: L2, thieu: F1 }, { thieu: 2 });
  eq([D.choAi, D.cho && D.cho.ai], ['kho', 'Kho tổng'], 'việc chính vẫn là kho mang sang');
  eq((D.cho2 || []).map((c) => c.ai), ['Quản lý LHP'], 'thêm: quản lý xác nhận hàng bù');
  eq(['ql', 'qlt', 'kt', 'chu'].map((v) => locPhieu([D], 'toi', v).length), [1, 1, 0, 0], 'Việc của tôi: quản lý thấy phiếu có hàng bù chờ xác nhận');
  const F2 = [F1[0], { ...F1[1], cho_ql: 0, cho_kt: 1 }];
  const E = g({ ivt_at: null, lines: L2, thieu: F2 }, { thieu: 2 });
  eq((E.cho2 || []).map((c) => c.ai), ['Kế toán'], 'thêm: kế toán chốt hàng bù');
  eq(['ql', 'kt'].map((v) => locPhieu([E], 'toi', v).length), [0, 1], 'Việc của tôi: kế toán thấy phiếu có hàng bù chờ chốt');
  eq((g({ ivt_at: null, lines: [ln('SỮA', 12, 10)], thieu: [F1[0]] }, { thieu: 1 }).cho2 || []).length, 0, 'không có lần nhận bù chờ → không thêm ai');
  // phiếu đang chờ kế toán soát mà kho đã giao bù chờ quản lý xác nhận → quản lý cũng thấy
  const G = g({ kt_at: null, ivt_at: null, lines: L2, thieu: F1 }, { thieu: 2 });
  eq([G.cho && G.cho.ai, (G.cho2 || []).map((c) => c.ai).join()], ['Kế toán', 'Quản lý LHP'], 'chờ kế toán soát + hàng bù chờ quản lý');
  // 5. hàng thừa ngoài phiếu ghi hết là hàng bù → không còn thừa
  const H = g({ kt_at: null, ivt_at: null, lines: [{ ...ln('ĐƯỜNG', null, 1, 1, 1), bu_link: 1, bu_co: 0 }] });
  eq(dongCon(H).filter((x) => x.k === 'thua').length, 0, 'ngoài phiếu ghi hết là hàng bù → không còn dòng Hàng thừa'); }
// tệp 324 (rà soát): dòng nhắc quản lý ghi đúng số thừa thật; số trùng món kho đang nợ ghi riêng khi khác
{ const L = (o) => ({ name: 'Sữa thử', unit: 'Hộp', qty_invoice: 12, qty_received: 14, qty_checked: null, bu_link: 0, bu_co: 2, ...o });
  eq(nhacBuCo([L({})]), 'Sữa thử thừa 2 Hộp', 'thừa 2, trùng nợ 2 → chỉ ghi thừa 2');
  eq(nhacBuCo([L({ qty_received: 15 })]), 'Sữa thử thừa 3 Hộp (2 Hộp trùng món kho đang nợ)', 'thừa 3 mà kho nợ 2 → không ghi "thừa 2"');
  eq(nhacBuCo([L({ qty_received: 15, qty_checked: 13, bu_co: 1 })]), 'Sữa thử thừa 1 Hộp', 'quản lý thấy 13 → thừa 1');
  eq(nhacBuCo([L({ qty_received: 15, bu_link: 1, bu_co: 1 })]), 'Sữa thử thừa 2 Hộp (1 Hộp trùng món kho đang nợ)', 'đã ghi 1 là hàng bù → thừa còn 2');
  eq(nhacBuCo([L({ name: 'Đường thử', unit: 'Kg', qty_invoice: null, qty_received: 2, bu_co: 1 })]), 'Đường thử thừa 2 Kg (1 Kg trùng món kho đang nợ)', 'ngoài phiếu');
  eq(nhacBuCo([L({ bu_co: 0 }), L({ name: 'Cam thử', qty_received: 13, bu_co: 1, unit: '' })]), 'Cam thử thừa 1', 'bỏ món không trùng nợ; không có đơn vị');
  eq(nhacBuCo([L({ bu_co: 0 })]), '', 'không món nào → rỗng'); }
// ---- Rà soát giao hàng 19/12, đợt 1 (chỉ hiển thị) ----
// (1) Món thiếu kế toán đóng mà KHÔNG có lần nhận hàng bù (huỷ, hoặc "Đã giao bù" ghép tay bằng dòng hoá đơn khác) → không hiện như đã giao xong
{ const L1 = { id: 501, name: 'HƯỚNG DƯƠNG', unit: 'Gói', qty_invoice: 40, qty_received: 0, qty_checked: 0, photos: 0, price: 5500, amount: 220000 };
  const L2 = { id: 502, name: 'BỘT CACAO', unit: 'Gói', qty_invoice: 3, qty_received: 0, qty_checked: 0, photos: 0, price: 95000, amount: 285000 };
  const L3 = { id: 503, name: 'SỮA', unit: 'Hộp', qty_invoice: 10, qty_received: 10, qty_checked: 10, photos: 1 };
  const d = row(157, 'HS', '11', 4565400, { lines: [L1, L2, L3], thieu: [], bu_da: [], n_fu_done: 2 });
  const tt = { rows: [t(157, 4565400)] };
  const FU = [
    { id: 27, invoice_id: 157, line_id: 501, kind: 'bu', name: 'HƯỚNG DƯƠNG', unit: 'Gói', qty: 40, amount: 220000, status: 'huy', note: 'đã giao', resolved_by: 'Kế toán A', resolved_at: '2026-12-17 11:44:57', how: null },
    { id: 28, invoice_id: 157, line_id: 502, kind: 'bu', name: 'BỘT CACAO', unit: 'Gói', qty: 3, amount: 285000, status: 'huy', note: 'đã giao', resolved_by: 'Kế toán A', resolved_at: '2026-12-17 11:45:03', how: null },
    { id: 90, invoice_id: 999, line_id: 1, kind: 'bu', name: 'X', qty: 1, amount: 1, status: 'huy' },   // phiếu khác: bỏ qua
  ];
  const p = ghepPhieu({ rows: [d] }, tt, FU)[0];
  eq(p.dongTay.map((x) => [x.ten, x.so, x.tien, x.cach, x.ghi]), [['HƯỚNG DƯƠNG', 40, 220000, 'huy', 'đã giao'], ['BỘT CACAO', 3, 285000, 'huy', 'đã giao']], 'rs19 món thiếu kế toán huỷ, dòng vẫn thiếu → dongTay');
  eq(p.dongTayTien, 505000, 'rs19 tổng tiền món thiếu đóng không có hàng bù');
  const c = dongCon(p).find((x) => x.k === 'thieu');
  eq([c.huyHet, c.buoc.some((b) => b.xong), c.tay.length, c.cho], [true, false, 2, null], 'rs19 dòng Hàng thiếu: không có bước nào ✓, không chờ ai');
  eq(/kế toán đóng 2 món không có hàng bù/.test(buocCua(p).buoc[1].chu) && buocCua(p).buoc[1].kieu === 'warn', true, `rs19 bước 2 ghi rõ (${buocCua(p).buoc[1].chu})`);
  const d2 = { ...d, lines: [{ ...L1, qty_received: 40, qty_checked: 40, photos: 1 }, { ...L2, qty_received: 3, qty_checked: 3, photos: 1 }, L3] };
  eq(ghepPhieu({ rows: [d2] }, tt, FU)[0].dongTay.length, 0, 'rs19 dòng đã đủ (gõ sai tên rồi ghép tên) → không cảnh báo');
  eq(ghepPhieu({ rows: [d] }, tt)[0].dongTay.length, 0, 'rs19 không đọc được danh sách món đã xử lý → như cũ');
  const FU2 = [{ id: 11, invoice_id: 157, line_id: 501, kind: 'bu', name: 'HƯỚNG DƯƠNG', unit: 'Gói', qty: 40, amount: 220000, status: 'xong', how: null, resolved_doc: 'XNB00001028', note: null }];
  const p3 = ghepPhieu({ rows: [{ ...d, lines: [L1, L3] }] }, tt, FU2)[0];
  eq(p3.dongTay.map((x) => [x.cach, x.doc]), [['ghep', 'XNB00001028']], 'rs19 "Đã giao bù" ghép tay bằng dòng hoá đơn khác → cách ghép');
  eq(dongCon(p3).find((x) => x.k === 'thieu').huyHet, true, 'rs19 ghép tay cũng không hiện như đã giao xong');
  eq(ghepPhieu({ rows: [{ ...d, lines: [L1, L3] }] }, tt, [{ ...FU2[0], how: 'nhan_bu' }])[0].dongTay.length, 0, 'rs19 nhận hàng bù thật → không cảnh báo');
  const p4 = ghepPhieu({ rows: [{ ...d, thieu: [{ id: 29, name: 'BỘT CACAO', unit: 'Gói', qty: 3, got: 0, cho_ql: 0, cho_kt: 0, items: [] }] }] }, tt, [FU[0]])[0];
  const c4 = dongCon(p4).find((x) => x.k === 'thieu');
  eq([c4.huyHet, c4.tay.length, c4.cho && c4.cho.ai], [false, 1, 'Kho tổng'], 'rs19 một món huỷ, một món còn chờ kho → vẫn chờ Kho tổng, ghi riêng món huỷ');
  const W = canhTraKho([{ id: 157, total: 4565400 }, { id: 1041, total: 2150000 }], [p, by(1041)]);
  eq([W.so, W.tien, W.ds.length, W.ds[0].mon], [1, 505000, 1, 'HƯỚNG DƯƠNG 40 Gói, BỘT CACAO 3 Gói'], 'rs19 hộp Trả kho: 1 phiếu có món thiếu đóng không có hàng bù');
  eq(canhTraKho([{ id: 1041, total: 2150000 }], [by(1041)]).so, 0, 'rs19 không phiếu nào → không cảnh báo');
  eq(canhTraKho([{ id: 157 }], []).so, 0, 'rs19 phiếu không có trong danh sách đã tải → bỏ qua'); }
// (2) Hàng thừa kiểu cũ (chờ hoá đơn bổ sung): kế toán đã huỷ / đã có hoá đơn bổ sung → dòng Hàng thừa không còn "chờ kho làm thêm phiếu IVT"
{ const L = { id: 601, name: 'CAM', unit: 'Kg', qty_invoice: 2.1, qty_received: 3, qty_checked: 3, photos: 1 };
  const d = row(56, 'ĐK', '23', 1158900, { lines: [L], thieu: [], bu_da: [] });
  const tt = { rows: [t(56, 1158900)] };
  const c = (fu) => dongCon(ghepPhieu({ rows: [d] }, tt, fu)[0]).find((x) => x.k === 'thua');
  const h = c([{ id: 12, invoice_id: 56, line_id: 601, kind: 'hd_bs', name: 'CAM', unit: 'Kg', qty: 0.9, status: 'huy', note: '.' }]);
  eq([h.dang >= h.buoc.length, h.cho, /Kế toán huỷ/.test(h.ghi || '')], [true, null, true], `rs19 hàng thừa kế toán huỷ hoá đơn bổ sung → dòng đã xong (${h.ghi})`);
  const x = c([{ id: 13, invoice_id: 56, line_id: 601, kind: 'hd_bs', name: 'CAM', unit: 'Kg', qty: 0.9, status: 'xong', resolved_ref: 'HD-77', note: null }]);
  eq([x.dang >= x.buoc.length, /hoá đơn bổ sung/.test(x.ghi || '') && /HD-77/.test(x.ghi || '')], [true, true], `rs19 đã có hoá đơn bổ sung → dòng đã xong (${x.ghi})`);
  const o = c([{ id: 14, invoice_id: 56, line_id: 601, kind: 'hd_bs', name: 'CAM', unit: 'Kg', qty: 0.9, status: 'cho' }]);
  eq(!!o.cho && o.cho.ai === 'Kho tổng', true, 'rs19 hoá đơn bổ sung còn chờ → như cũ');
  eq(!!c(undefined).cho, true, 'rs19 không đọc được danh sách → như cũ'); }
// (3) "Đang chờ" đúng người làm được
{ const base = row(149, 'ĐK', '08', null, { doc_no: null, state: 'cho_hoa_don', recon_at: null, kt_at: null, ivt_at: null, has_doc: false, n_unphoto: 0,
    lines: [{ id: 701, name: 'SỮA ĐẶC', unit: 'ML', qty_invoice: null, qty_received: 2, qty_checked: 2, checked_at: '2026-12-09 10:00:00', photos: 1 }] });
  const p = ghepPhieu({ rows: [base] }, { rows: [] })[0];
  eq([p.cho && p.cho.ai, /hoá đơn bù/.test((p.cho && p.cho.viec) || ''), p.choAi], ['Kế toán', true, 'kt'], 'rs19 quản lý soát đủ món, chờ hoá đơn bù → chờ Kế toán (Việc của tôi kế toán)');
  const p2 = ghepPhieu({ rows: [{ ...base, lines: [{ ...base.lines[0], checked_at: null, qty_checked: null }] }] }, { rows: [] })[0];
  eq([p2.cho.ai, p2.cho2.some((x) => x.ai === 'Kế toán' && /hoá đơn bù/.test(x.viec))], ['Quản lý ĐK', true], 'rs19 còn món chưa soát → quản lý soát + kế toán tải hoá đơn bù');
  eq(ghepPhieu({ rows: [{ ...base, has_doc: undefined }] }, { rows: [] })[0].cho.ai, 'Quản lý ĐK', 'rs19 máy chủ không gửi has_doc → như cũ');
  const d = row(73, 'ĐK', '25', 2000000, { recon_at: '2026-11-26T10:00:00', kt_at: '2026-11-27T10:00:00', ivt_at: null, n_unphoto: 1,
    lines: [{ id: 472, name: 'QUẤT', unit: 'Kg', qty_invoice: 0.5, qty_received: 0, qty_checked: 5, photos: 0 }] });
  const q = ghepPhieu({ rows: [d] }, { rows: [t(73, 2000000, { ly_do: 'Thiếu ảnh 1 món' })] })[0];
  eq([q.cho.ai, /mở lại bước 4/.test(q.cho.viec), q.choAi], ['Kế toán', true, 'kt'], `rs19 quản lý đã xác nhận xong mà còn món có hàng không ảnh → nhân viên không chụp được nữa → chờ kế toán (${q.cho.viec})`);
  const q2 = ghepPhieu({ rows: [{ ...d, kt_at: null }] }, { rows: [t(73, 2000000)] })[0];
  eq([q2.cho.ai, /mở lại/.test(q2.cho.viec)], ['Kế toán', false], 'rs19 kế toán chưa soát xong → chọn số ở bước 4, không cần mở lại'); }
// (4) "Việc của tôi" gom mọi tháng: tháng khác còn việc (phiếu còn thiếu bước / chưa trả)
eq(thangKhac('2026-12', [{ work_date: '2026-11-20' }, { work_date: '2026-12-02' }], [{ work_date: '2026-11-05', tra: null }, { work_date: '2026-10-01', tra: { trang_thai: 'xong' } }, { work_date: '2026-10-09', tra: { trang_thai: 'cho' } }]),
  ['2026-11', '2026-10'], 'rs19 tháng khác còn việc: mới trước, bỏ tháng đang xem, bỏ phiếu đã trả xong');
eq(thangKhac('2026-12', null, null), [], 'rs19 không có gì → rỗng');
eq(thangKhac('2026-12', [{ work_date: null }, {}], [{}]), [], 'rs19 dòng thiếu ngày → bỏ qua');
// (5) "Bỏ tích hết" chỉ phiếu tháng + cơ sở đang xem (anh Tiến 17/12)
{ const D = [{ id: 1, work_date: '2026-11-03', branch_id: 2 }, { id: 2, work_date: '2026-12-01', branch_id: 2 }, { id: 3, work_date: '2026-11-09', branch_id: 3 }];
  eq(daXem(D, '2026-11', null).map((r) => r.id), [1, 3], 'rs19 Bỏ tích hết: tháng đang xem, mọi cơ sở');
  eq(daXem(D, '2026-11', 3).map((r) => r.id), [3], 'rs19 Bỏ tích hết: tháng + cơ sở đang xem');
  eq(daXem(null, '2026-11', null), [], 'rs19 không có phiếu đã tích'); }
// (6) Quản lý chỉ được giao việc hàng (không giao tiền): máy chủ không gửi dòng trả kho → phần trả kho ẩn, không ghi "Chưa rõ",
//     phiếu đã nhập kho IVT không tính "Còn vướng" (việc còn lại là của Chủ / kế toán)
{ const A = row(201, 'HS', '10', 900000); const B = row(202, 'HS', '11', 800000, { kt_at: null, ivt_at: null });
  const P2 = ghepPhieu({ rows: [A, B] }, { rows: [] }); const a = P2.find((p) => p.id === 201); const b = P2.find((p) => p.id === 202);
  eq([a.ttAn, a.cho, a.traDuoc, a.daTra], [true, null, false, false], 'rs19 không có dòng trả kho, đã nhập kho IVT → không chờ ai, không "Chưa rõ"');
  eq([b.ttAn, b.cho && b.cho.ai], [true, 'Kế toán'], 'rs19 không có dòng trả kho, còn bước kế toán → vẫn chờ kế toán');
  eq(tongHop(P2).vuong.so, 1, 'rs19 phiếu đã nhập kho IVT mà không thấy dòng trả kho → không tính Còn vướng');
  eq(locPhieu(P2, 'vuong', 'ql').map((p) => p.id), [202], 'rs19 thẻ Còn vướng chỉ còn phiếu chưa xong bước');
  eq(ghepPhieu({ rows: [A] }, { rows: [t(201, 900000)] })[0].ttAn, false, 'rs19 có dòng trả kho → như cũ'); }
// đợt 4 (22/12, rà soát mục 15): phiếu nhận 0 hết (kho không giao gì) → không có hàng để chụp: cột Ảnh xong, không vàng mãi
{ const P0 = ghepPhieu({ rows: [row(301, 'LHP', '05', 100, { lines: [ln('SỮA', 10, 0, 0), ln('ĐƯỜNG', 4, 0, 0)] })] }, { rows: [t(301, 100)] });
  eq(P0[0].o.anh.kieu, 'ok', 'd4 phiếu nhận 0 hết: cột Ảnh xong'); eq(P0[0].o.anh.chu, 'Không có hàng', 'd4 chữ cột Ảnh');
  const P1 = ghepPhieu({ rows: [row(302, 'LHP', '05', 100, { n_unphoto: 1, lines: [ln('SỮA', 10, 10, 0), ln('ĐƯỜNG', 4, 0, 0)] })] }, { rows: [t(302, 100)] });
  eq(P1[0].o.anh.kieu, 'warn', 'd4 có hàng thiếu ảnh vẫn vàng'); }
if (loi.length) { print('HỎNG ' + loi.length + '/' + n + '\n' + loi.join('\n')); throw new Error('hỏng'); }
print('ĐẠT ' + n + '/' + n);
