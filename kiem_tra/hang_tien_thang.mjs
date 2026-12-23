// Bài thử hàm thuần tienThang (tệp 351, rà soát Hàng hoá 23/12/2026): tiền hàng tháng một số = tổng phiếu kho IVT. Số giả.
// Chạy: jsc -m kiem_tra/hang_tien_thang.mjs
import { tienThang } from '../docs/js/hang_ivt_tinh.js';
let n = 0; const loi = [];
const eq = (a, b, t = '') => { n += 1; if (JSON.stringify(a) !== JSON.stringify(b)) loi.push(`ý ${n} ${t}: được ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`); };
eq(tienThang(null), null, 'vai không xem tiền'); eq(tienThang(undefined), null);
// máy chủ cũ (trước tệp 351): payable còn là số đã trừ / cộng — web KHÔNG dùng
let T = tienThang({ invoices: 1000000, n_invoices: 3, bu: 100000, hd_bs: 30000, payable: 930000 });
eq(T.phaiTra, 1000000, 'phải trả = tổng phiếu, không trừ giao bù, không cộng hoá đơn bổ sung'); eq(T.tong, 1000000); eq(T.n, 3);
eq([T.bu, T.bs, T.nhac], [100000, 30000, true], 'hai khoản chỉ còn là lời nhắc'); eq([T.buDs, T.bsDs], [[], []], 'máy chủ cũ không có từng dòng');
// máy chủ mới: kèm từng dòng; dòng không có tiền bị bỏ
T = tienThang({ invoices: 1000000, n_invoices: 3, bu: 100000, hd_bs: 30000, payable: 1000000, mot_so: true,
  bu_ds: [{ doc_no: 'P2', name: 'Trà', qty: 2, unit: 'Hộp', amount: 100000, goc_doc: 'P1' }, { doc_no: 'P3', name: 'Không tiền', amount: 0 }, null],
  hd_bs_ds: [{ ref: 'HD1', name: 'Sả', qty: 2, amount: 30000 }] });
eq(T.phaiTra, 1000000); eq(T.buDs.length, 1, 'bỏ dòng không tiền / dòng rỗng'); eq(T.buDs[0].doc_no, 'P2'); eq(T.bsDs[0].ref, 'HD1');
// tháng sạch: không nhắc
T = tienThang({ invoices: 500000, n_invoices: 2, bu: 0, hd_bs: 0, payable: 500000 });
eq([T.phaiTra, T.nhac, T.bu, T.bs], [500000, false, 0, 0], 'tháng không có khoản cần đối chiếu');
// số dạng chữ / thiếu trường (máy chủ trả numeric thành chữ)
T = tienThang({ invoices: '750000', n_invoices: '4', bu: null, hd_bs: '0', bu_ds: 'x' });
eq([T.phaiTra, T.n, T.nhac, T.buDs], [750000, 4, false, []], 'số dạng chữ, danh sách sai kiểu');
eq(tienThang({}).phaiTra, 0, 'tháng chưa có phiếu');
print(loi.length ? `HỎNG ${loi.length}/${n}\n` + loi.join('\n') : `ĐẠT ${n}/${n}`);
