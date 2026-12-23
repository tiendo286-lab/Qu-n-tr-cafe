// Rà soát 23/12/2026 (lỗi L6): ô "Chờ Chủ duyệt" ở khung Chênh lệch tiền đếm theo ĐỀ NGHỊ, không đếm gấp đôi đề nghị ghép ca.
// Chạy: jsc -m kiem_tra/chenh_lech_cho_chu_344.mjs   (số và tên trong bài đều là số giả, tên giả)
import { choChu, filterRows, gapRows, summary } from '../docs/js/chenh_lech_tinh.js';
let n = 0;
const ok = (c, m) => { if (!c) throw new Error('KIỂM TRA THẤT BẠI: ' + m); n++; };
const ca = (id, date, shift) => ({ id, date, shift, cash_mode: 'ca', start_tm: 1000000, staff: 'A, B', recon_money_done: true, done: { by: 'QL', at: 'x' } });
const lech = (id, caId, date, pm, book, amount, o = {}) => ({ id, ca_id: caId, date, pm, book, col: 'lech', amount, gross: amount, ...o });
const gap = (kind, avail, o = {}) => ({ kind, avail, item: 'chuyen_khoan', people: [], tl: [], decisions: [], debts: [], matches: [], qc_wait: [], cands: [], ...o });
const cho = (id, amount, w) => ({ id, with: w, amount, status: 'cho_duyet' });

// 2 đề nghị ghép ca đang chờ (mã 15: 40.000, mã 16: 65.000) — mỗi đề nghị hiện ở dòng ca thiếu VÀ dòng ca dư
const D = { branch: { id: 3, code: 'HS' }, cas: [ca(1, '2026-12-08', 'Sáng'), ca(2, '2026-12-09', 'Sáng'), ca(3, '2026-12-12', 'Sáng'), ca(4, '2026-12-12', 'Chiều')],
  items: [
    lech('a1', 1, '2026-12-08', 'ck', 'thu', 40000, { status: 'Ghép ca · ⏳ chờ Chủ duyệt', gap: gap('du', 0, { matches: [cho(15, 40000, 'ca Sáng 09/12')] }) }),
    lech('a2', 2, '2026-12-09', 'ck', 'chi', 40000, { status: 'Ghép ca · ⏳ chờ Chủ duyệt', gap: gap('thieu', 0, { matches: [cho(15, 40000, 'ca Sáng 08/12')] }) }),
    lech('a3', 3, '2026-12-12', 'ck', 'chi', 65000, { status: 'Ghép ca · ⏳ chờ Chủ duyệt', gap: gap('thieu', 0, { matches: [cho(16, 65000, 'ca Chiều 12/12')] }) }),
    lech('a4', 4, '2026-12-12', 'ck', 'thu', 65000, { status: 'Ghép ca · ⏳ chờ Chủ duyệt', gap: gap('du', 0, { matches: [cho(16, 65000, 'ca Sáng 12/12')] }) })] };
const R = gapRows(D); const S = summary(R);
ok(R.length === 4 && R.every((r) => r.st === 'chu'), 'cả 4 dòng (2 ca thiếu + 2 ca dư) đều ở trạng thái Chờ Chủ duyệt');
ok(S.chu.n === 2 && S.chu.v === 105000, 'ô tổng: 2 đề nghị, 105.000 (trước sửa: 4 khoản, 210.000) — ' + JSON.stringify(S.chu));
ok(filterRows(R, { st: 'chu' }).length === 4, 'bấm lọc Chờ Chủ duyệt vẫn thấy đủ 4 dòng (dòng không bị bớt)');
ok(R.every((r) => r.waits.length === 1) && S.thieu.n === 2 && S.thieu.v === 105000 && S.du.n === 2 && S.du.v === 105000, 'mỗi dòng vẫn giữ nút Duyệt / Từ chối; ô Tổng thiếu / Tổng dư không đổi');

// chỉ xem một nửa (vd lọc "Chỉ thiếu"): mỗi đề nghị vẫn đếm đúng một lần
const c1 = choChu(R.filter((r) => r.amt < 0));
ok(c1.n === 2 && c1.v === 105000, 'chỉ dòng ca thiếu: vẫn 2 đề nghị, 105.000');

// trộn: 1 đề nghị ghép (2 dòng) + 1 đề nghị Quán chịu (1 dòng, còn lại 40.000) + 1 dòng ghép đã duyệt (không tính)
const D2 = { branch: { id: 3, code: 'HS' }, cas: [ca(1, '2026-12-08', 'Sáng'), ca(2, '2026-12-09', 'Sáng'), ca(3, '2026-12-10', 'Sáng'), ca(4, '2026-12-11', 'Sáng')],
  items: [
    lech('b1', 1, '2026-12-08', 'tm', 'thu', 60000, { status: 'Ghép ca · ⏳ chờ Chủ duyệt', gap: gap('du', 0, { item: 'tien_mat', matches: [cho(21, 60000, 'ca Sáng 09/12')] }) }),
    lech('b2', 2, '2026-12-09', 'tm', 'chi', 90000, { status: 'Ghép ca · ⏳ chờ Chủ duyệt', gap: gap('thieu', 30000, { item: 'tien_mat', matches: [cho(21, 60000, 'ca Sáng 08/12')] }) }),
    lech('b3', 3, '2026-12-10', 'tm', 'chi', 100000, { gap: gap('thieu', 40000, { item: 'tien_mat', qc_wait: [{ id: 9, by: 'QL', amount: 60000 }] }) }),
    lech('b4', 4, '2026-12-11', 'tm', 'chi', 70000, { status: 'Đã xử lý', gap: gap('thieu', 0, { item: 'tien_mat', matches: [{ id: 22, with: 'ca khác', amount: 70000, status: 'da_duyet' }] }) })] };
const S2 = summary(gapRows(D2));
ok(S2.chu.n === 2 && S2.chu.v === 120000, 'trộn ghép + quán chịu: 2 đề nghị (ghép 60.000 + quán chịu 60.000) = 120.000 — ' + JSON.stringify(S2.chu));
ok(S2.xong.v === 70000, 'đề nghị ghép đã duyệt nằm ở ô Đã xử lý, không vào ô Chờ Chủ duyệt');

// hai đề nghị KHÁC nhau cùng số tiền, cùng một dòng: vẫn đếm 2 (chỉ gộp khi cùng mã)
const D3 = { branch: { id: 3, code: 'HS' }, cas: [ca(1, '2026-12-08', 'Sáng')],
  items: [lech('c1', 1, '2026-12-08', 'tm', 'chi', 100000, { status: 'Ghép ca · ⏳ chờ Chủ duyệt', gap: gap('thieu', 0, { item: 'tien_mat', matches: [cho(31, 50000, 'ca X'), cho(32, 50000, 'ca Y')] }) })] };
const S3 = summary(gapRows(D3));
ok(S3.chu.n === 2 && S3.chu.v === 100000, 'hai đề nghị khác mã, cùng số tiền: đếm 2, 100.000');

// dòng máy chủ ghi "chờ Chủ duyệt" mà không kèm đề nghị nào có mã: đếm 1 dòng, tiền 0 (như cũ)
const c4 = choChu([{ handled: [] }, { handled: [{ wait: false, amount: 5 }] }]);
ok(c4.n === 2 && c4.v === 0 && choChu([]).n === 0 && choChu([]).v === 0, 'dòng không có mã đề nghị: mỗi dòng đếm 1; không có dòng thì 0');
print('ĐẠT ' + n + ' kiểm tra');
