// Bài thử hàm thuần của trang Hàng hoá theo phiếu IVT (đợt 1). Chạy: jsc -m kiem_tra/hang_ivt_tinh.mjs
import { apIvt, buocCua, dongCon, ghepPhieu, locPhieu, tongIvt, nnbCua, tongHop } from '../docs/js/hang_ivt_tinh.js';
let n = 0; const loi = [];
const eq = (a, b, t = '') => { n += 1; if (JSON.stringify(a) !== JSON.stringify(b)) loi.push(`ý ${n} ${t}: được ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`); };
const ln = (name, inv, rec, anh = 1, chk = rec) => ({ name, unit: 'Hộp', qty_invoice: inv, qty_received: rec, qty_checked: chk, photos: anh ? [{ id: 1 }] : [] });
const row = (id, cs, day, total, o = {}) => ({ id, doc_no: 'XNB0000' + id, branch_id: cs.length, branch_code: cs, work_date: '2026-11-' + day, total, state: 'da_nhan',
  received_at: '2026-11-' + day + 'T09:00:00', received_by: 'Nhân viên A', recon_at: '2026-11-' + day + 'T12:00:00', kt_at: '2026-11-' + day + 'T15:00:00', n_unphoto: 0, lines: [ln('SỮA', 10, 10), ln('ĐƯỜNG', 4, 4)], ...o });
const NH = { rows: [
  row(1041, 'LHP', '03', 2150000),
  row(1047, 'ĐK', '05', 3400000, { lines: [ln('SỮA', 10, 8), ln('CÚC', 3, 0, 0), ln('CÀ PHÊ', 5, 5)] }),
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
  t(1041, 2150000, { tra: { trang_thai: 'xong', ngay: '2026-11-30' } }), t(1047, 3400000, { thieu: 2 }), t(1052, 1800000, { ly_do: 'Chưa nhận hàng' }),
  t(1060, 2760000, { ly_do: 'Quản lý chưa đối soát' }), t(1066, 4120000, { ly_do: 'Quản lý chưa đối soát' }), t(1071, 1240000, { ly_do: 'Kế toán chưa đối soát' }),
  t(2071, null, { tach: true, ly_do: 'Chưa có hoá đơn kho' }), t(1075, null, { ly_do: 'Chưa có hoá đơn kho' }), t(1080, 2980000, { tick: true }), t(1085, 3310000),
] };
eq(nnbCua('XNB00001106'), 'NNB00001106'); eq(nnbCua(''), ''); eq(nnbCua(null), ''); eq(nnbCua('HD-12'), '');
const P = ghepPhieu(NH, TT); const by = (id) => P.find((p) => p.id === id);
eq(P.length, 9, 'phiếu tách không thành dòng');
eq(by(1041).o.hang.kieu, 'ok'); eq(by(1041).daTra, true); eq(by(1041).cho, null); eq(by(1041).nnb, 'NNB00001041'); eq(by(1041).o.tra.kieu, 'ok');
eq(by(1047).o.hang.chu, 'Thiếu 2 món'); eq(by(1047).cho.ai, 'Kho tổng'); eq(by(1047).traDuoc, true, 'máy chủ vẫn cho trả phiếu thiếu (đợt 1 chưa đổi luật)');
eq(by(1052).o.hang.kieu, 'off'); eq(by(1052).cho.ai, 'Nhân viên HS'); eq(by(1052).o.anh.kieu, 'off'); eq(by(1052).nhan.length, 0);
eq(by(1060).o.anh.chu, '6/9'); eq(by(1060).o.anh.kieu, 'warn'); eq(by(1060).cho.viec.startsWith('chụp bù ảnh'), true); eq(by(1060).cho.ai, 'Nhân viên LL');
eq(by(1066).cho.ai, 'Quản lý LHP'); eq(by(1066).o.ql.kieu, 'warn');
eq(by(1071).thua.length, 1); eq(by(1071).thua[0].coPhieu, false); eq(by(1071).cho.ai, 'Kế toán'); eq(by(1071).o.hang.kieu, 'warn');
const kp = by(1075); eq(kp.xnb, ''); eq(kp.nnb, ''); eq(kp.tien, null); eq(kp.cho.ai, 'Kế toán'); eq(kp.cho.viec.startsWith('ghép phiếu IVT'), true); eq(kp.traDuoc, false);
eq(by(1080).traDuoc, true); eq(by(1080).cho, null); eq(by(1080).o.tra.chu, 'Đã tích'); eq(by(1085).o.tra.chu, 'Chưa trả');
eq(by(1041).mon.length, 2); eq(by(1047).mon[1].coAnh, false); eq(by(1047).mon[0].kieu, 'warn'); eq(by(1041).nhan[0].ai, 'Nhân viên A');
P.forEach((p) => { eq(p.o.ivt.kieu, 'mute'); eq(p.o.ivt.chu, 'Chưa có số liệu IVT'); });
eq(P[0].id, 1085, 'ngày mới nhất trước');
const T = tongHop(P);
eq(T.tong.so, 8, 'không đếm phiếu chưa có phiếu kho');
eq(T.tong.tien, 2150000 + 3400000 + 1800000 + 2760000 + 4120000 + 1240000 + 2980000 + 3310000);
eq(T.daTra.so, 1); eq(T.daTra.tien, 2150000); eq(T.traDuoc.so, 3); eq(T.traDuoc.tien, 3400000 + 2980000 + 3310000); eq(T.vuong.so, 5);
eq(T.traDuoc.so + T.vuong.so + T.daTra.so, 9);
eq(locPhieu(P, 'vuong').length, 5); eq(locPhieu(P, 'vuong').every((p) => p.cho), true); eq(locPhieu(P, 'tra').length, 3); eq(locPhieu(P, 'all').length, 9); eq(locPhieu(P, 'la').length, 9);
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
const P6 = ghepPhieu({ rows: [row(9, 'HS', '04', 100, { n_unphoto: undefined, lines: [{ name: 'A', unit: 'Hộp', qty_invoice: 2, qty_received: 2, qty_checked: 2, photos: 2 }, { name: 'B', unit: 'Hộp', qty_invoice: 1, qty_received: 1, qty_checked: 1, photos: 0 }] })] }, { rows: [t(9, 100)] });
eq(P6[0].mon[0].coAnh, true, 'ảnh là số'); eq(P6[0].mon[1].coAnh, false); eq(P6[0].o.anh.chu, '1/2'); eq(P6[0].cho.viec, 'chụp bù ảnh 1 món');
const T0 = tongHop([]); eq(T0.tong, { so: 0, tien: 0 }); eq(T0.vuong, { so: 0, tien: 0 });
// phiếu tách mà phiếu gốc không có trong danh sách: vẫn hiện một dòng
eq(ghepPhieu({ rows: [NH.rows[6]] }, { rows: [] }).length, 1);
// ---- đợt 2: ghép trạng thái IVT ----
{ const W = ghepPhieu({ rows: [row(21, 'LHP', '01', 100), row(22, 'LHP', '02', 200), row(23, 'LHP', '03', 300, { kt_at: null }), row(24, 'LHP', '04', 400), row(25, 'LHP', '05', 500), row(26, 'LHP', '06', 600)] },
    { rows: [21, 22, 23, 24, 25, 26].map((i) => t(i, (i - 20) * 100)) });
  eq(apIvt(W, null), W, 'chưa có số liệu IVT: giữ nguyên'); eq(apIvt(W, {}).length, 6);
  const x = (i) => W.find((p) => p.id === i).xnb;
  const IV = { luc: '2026-12-17 08:00', tu: '2026-11-01', den: '2026-12-31', rows: [
    { xnb: x(21), nnb: 'NNB-A', tt: 'xong', xuat: '2026-11-01', nhap: '2026-11-02', tien: 100, cs: 'LHP' },
    { xnb: x(22), tt: 'cho', xuat: '2026-11-02', nhap: null, tien: 200, cs: 'LHP' },
    { xnb: x(23), tt: 'xong', xuat: '2026-11-03', nhap: '2026-11-03', tien: 300, cs: 'LHP' },
    { xnb: x(24), tt: 'huy', xuat: '2026-11-04', nhap: null, tien: 400, cs: 'LHP' },
    { xnb: x(25), tt: 'cho', xuat: '2026-11-05', nhap: null, tien: 555, cs: 'LHP' },
    { xnb: 'XNB999', tt: 'cho', xuat: '2026-11-07', nhap: null, tien: 700, cs: 'HS' },
    { xnb: 'XNB998', tt: 'huy', xuat: '2026-11-07', nhap: null, tien: 800, cs: 'HS' }] };
  const Q = apIvt(W, IV); const g = (i) => Q.find((p) => p.id === i);
  eq(Q.length, 7, 'thêm 1 phiếu IVT có mà web chưa có, bỏ phiếu đã huỷ');
  eq(g(21).o.ivt, { kieu: 'ok', chu: 'Hoàn thành 02/11' }); eq(g(21).nnb, 'NNB-A'); eq(g(21).lech, null);
  eq(g(22).o.ivt.chu, 'Chờ nhập'); eq(g(22).cho.ai, 'Kế toán'); eq(/Nhập kho/.test(g(22).cho.viec), true); eq(g(22).traDuoc, W.find((p) => p.id === 22).traDuoc, 'không đổi luật trả');
  eq(g(23).o.ivt.chu, 'Đã nhập trước khi soát'); eq(/chưa soát xong/.test(g(23).lech), true); eq(g(23).cho.viec, 'soát ảnh', 'việc trên web giữ nguyên');
  eq(g(24).o.ivt.chu, 'Đã huỷ trên IVT'); eq(!!g(24).lech, true);
  eq(/^Lệch tiền: IVT 555đ, web 500đ/.test(g(25).lech), true);
  eq(g(26).o.ivt.chu, 'IVT không có phiếu này'); eq(!!g(26).lech, true);
  const n1 = Q.find((p) => p.ngoaiWeb); eq(n1.xnb, 'XNB999'); eq(n1.id < 0, true); eq(n1.cho.ai, 'Kế toán'); eq(n1.o.hang.kieu, 'off');
  eq(W.find((p) => p.id === 21).o.ivt.chu, 'Chưa có số liệu IVT', 'không sửa danh sách gốc');
  const TI = tongIvt(Q, IV); eq(TI.xong.so, 2); eq(TI.cho.so, 3); eq(TI.lech, 5); eq(TI.huy, 2);
  eq(tongHop(Q).tong.so, 6, 'tổng tiền web không cộng phiếu web chưa có');
  eq(locPhieu(Q, 'chonhap').length, 3); eq(locPhieu(Q, 'lech').length, 5);
  const Q2 = apIvt(W, { tu: '2026-12-01', den: '2026-12-31', rows: [] }); eq(Q2[0].o.ivt.chu, 'Ngoài khoảng đã lấy'); eq(Q2[0].lech, null); }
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
  const P = mk([{ ...ln('CHANH', 3, 3, 1, 2.5), check_note: 'cân 2,5', kt_qty: 3, kt_note: 'ảnh 2 thấy đủ' }, ln('SỮA', 12, 10, 1, 10)]);
  const ch = P.mon.find((m) => m.ten === 'CHANH');
  eq(ch.nv, 3); eq(ch.ql, 2.5); eq(ch.kt, 3, 'số kế toán chọn'); eq(ch.ktGhi, 'ảnh 2 thấy đủ'); eq(ch.qlGhi, 'cân 2,5');
  eq(P.mon.find((m) => m.ten === 'SỮA').kt, null, 'kế toán chưa chọn thì null');
  const B = buocCua(P); eq(/^Thiếu 1 món/.test(B.buoc[1].chu), true, 'kế toán chốt chanh 3 = đủ: chỉ còn sữa thiếu — ' + B.buoc[1].chu);
  const P2 = mk([{ ...ln('CHANH', 3, 3, 1, 2.5), check_note: 'cân 2,5' }, ln('SỮA', 12, 10, 1, 10)]);
  eq(/^Thiếu 2 món/.test(buocCua(P2).buoc[1].chu), true, 'chưa có số kế toán: theo số quản lý'); }
// ---- Dòng con dưới phiếu: Hàng thiếu / Hàng thừa (anh Tiến 17/12: "tách thêm 1 hàng bên dưới nếu xảy ra 1 trong 2 trường hợp") ----
{ const mk = (o, tt = {}, ex = []) => ghepPhieu({ rows: [row(1401, 'LHP', '05', 100, o), ...ex] }, { rows: [t(1401, 100, tt)] })[0];
  // 1. nhân viên vừa nhận thiếu / thừa, quản lý chưa soát → đã có dòng con, số theo nhân viên
  const A = dongCon(mk({ recon_at: null, kt_at: null, lines: [ln('SỮA', 12, 10), ln('CAM', 5, 7), ln('ĐƯỜNG', 4, 4)] }));
  eq(A.map((x) => x.k), ['thieu', 'thua'], 'hai dòng con: thiếu trước, thừa sau');
  eq(A[0].mon, [{ ten: 'SỮA', dv: 'Hộp', so: 2 }]); eq(A[1].mon, [{ ten: 'CAM', dv: 'Hộp', so: 2, ngoai: false }]);
  eq(A[0].nguon, 'theo nhân viên ghi, chờ quản lý soát'); eq(A[0].dang, 0); eq(A[0].cho.ai, 'Kho tổng'); eq(/SỮA 2 Hộp/.test(A[0].cho.viec), true, A[0].cho.viec);
  eq(A[0].buoc.map((b) => b.ten), ['Kho mang sang', 'Nhận + ảnh', 'Quản lý xác nhận']);
  eq(A[1].buoc.map((b) => b.ten), ['Kho làm phiếu IVT', 'Kế toán ghép', 'Nhập kho IVT', 'Trả kho']); eq(A[1].cho.ai, 'Kho tổng');
  // 2. kế toán chốt cam 6 → thừa 1; nguồn "kế toán chốt"
  const B = dongCon(mk({ lines: [ln('SỮA', 12, 10), { ...ln('CAM', 5, 7), kt_qty: 6 }] }, { thieu: 1 }));
  eq(B[1].mon[0].so, 1, 'thừa theo số kế toán chốt'); eq(B[1].nguon, 'kế toán đã chốt'); eq(B[0].dang, 0, 'còn nợ kho: đang ở Kho mang sang');
  // 3. chưa nhận, hoặc đủ hàng → không có dòng con
  eq(dongCon(mk({ state: 'dang_chuyen', received_at: null, recon_at: null, kt_at: null, lines: [ln('SỮA', 12, null, 0, null)] })), [], 'chưa nhận');
  eq(dongCon(mk({})), [], 'đủ hàng');
  // 4. kho đã giao bù xong (quản lý đã soát, không còn nợ) → dòng thiếu xong hết
  const C = dongCon(mk({ lines: [ln('SỮA', 12, 10)], n_fu_done: 1 }, { thieu: 0 }));
  eq(C[0].dang, 3, 'thiếu đã xử lý: xong cả 3 bước'); eq(C[0].cho, null);
  // 5. phần thừa đã có phiếu IVT (phiếu con có số phiếu) → 2 bước đầu xong, chờ Nhập kho IVT
  const D = dongCon(mk({ kt_at: null, split_to: 1402, lines: [ln('CAM', 5, 7)] }, {}, [{ id: 1402, doc_no: 'XNB00001402', branch_id: 3, branch_code: 'LHP', work_date: '2026-11-05', state: 'da_nhan', split_from: 1401, lines: [ln('CAM', 2, 2)] }]));
  eq(D[0].k, 'thua'); eq(D[0].dang, 2, 'đã có phiếu thừa: đang ở Nhập kho IVT'); eq(D[0].cho.ai, 'Kế toán'); eq(/XNB00001402/.test(D[0].cho.viec), true, D[0].cho.viec);
  // 6. bước 5 của phiếu: còn nợ hàng thiếu thì ghi "Chờ hàng thiếu"
  const P = apIvt([mk({ lines: [ln('SỮA', 12, 10)] }, { thieu: 1 })], { tu: '2026-11-01', den: '2026-11-30', rows: [{ xnb: 'XNB00001401', nnb: 'NNB00001401', tt: 'cho', xuat: '2026-11-05', tien: 100, cs: 'LHP' }] })[0];
  eq(buocCua(P).buoc[4].chu, 'Chờ hàng thiếu'); }
if (loi.length) { print('HỎNG ' + loi.length + '/' + n + '\n' + loi.join('\n')); throw new Error('hỏng'); }
print('ĐẠT ' + n + '/' + n);
