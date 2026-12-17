// Bài thử hàm thuần docs/js/bang_cong_hrm_viec_tinh.js (Đối soát lương HRM bước ③, anh Tiến chốt 10/12/2026). Chạy: node kiem_tra/bang_cong_hrm_viec_tinh.mjs
import { danhDau, giaiKhoa, hrmTuPhat, nhoKhop, VIEC } from '../docs/js/bang_cong_hrm_viec_tinh.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const D = (k, kieu, o = {}) => ({ k, kieu, d: '2026-11-03', cs: 'LHP', ca: 'Sáng', khoa: !['gio_it', 'gio_nhieu', 'quen_phat'].includes(kieu) && !o.them, xong: false, ...o });
const SC0 = () => ({ dem: {}, lech: [
  { e: 1, code: 'NV01', name: 'Một', items: [D('lc:1:20261103:111', 'thieu_hrm'), D('lc:1:20261104:112', 'thieu_ra', { d: '2026-11-04' }), D('lc:1:20261105:117', 'gio_it', { d: '2026-11-05' })] },
  { e: 2, code: 'NV02', name: 'Hai', items: [D('ngx:50', 'nghi', { them: true, ng: { id: 50, lech: ['thieu_phieu'] }, nhom: 'tru' }), D('x2x:51', 'x2', { them: true, x2: { id: 51, duyet: true, lech: [] } })] },
  { e: 3, code: 'NV03', name: 'Ba', items: [D('ngx:52', 'nghi_cd', { them: true, ng: { id: 52, lech: [] }, nhom: 'chua' }), D('lc:3:20261103:115', 'thua_hrm')] },
] });
const P = { hrm: [
  { employee_id: 2, code: 'NV02', name: 'Hai', items: [{ k: 'tru:50', loai: 'tru' }, { k: 'phat:50', loai: 'phat' }, { k: 'x2:51', loai: 'x2' }, { k: 'am:2:70:1', loai: 'am' }, { k: 'tc:2:20261110:61', loai: 'tc' }, { k: 'tc:2:20261110:62', loai: 'tc' }] },
  { employee_id: 4, code: 'NV04', name: 'Bốn', items: [{ k: 'kt:9', loai: 'tay_c' }, { k: 'x2:99', loai: 'x2', tm: true }] },
], tm: [] };
const T = (o = {}) => new Map(['tru:50', 'phat:50', 'x2:51', 'am:2:70:1', 'tc:2:20261110:61', 'tc:2:20261110:62', 'kt:9'].map((k) => [k, { tien: 1000, trang: o[k] || 'chua', laCong: /^(x2|tc|kt)/.test(k) }]));
const nguoi = [{ employee_id: 1, code: 'NV01', name: 'Một' }, { employee_id: 5, code: 'NV05', name: 'Năm' }];
const p = (S, e) => S.lech.find((x) => x.e === e), it = (S, k) => S.lech.flatMap((x) => x.items).find((i) => i.k === k);

{ const S = danhDau(SC0(), P, T(), new Set(), nguoi);
  ok(it(S, 'lc:1:20261103:111').tich === 'khong' && it(S, 'lc:1:20261103:111').tt === 'mo' && it(S, 'lc:1:20261103:111').viec === 'hrm', '1. HRM không có ca: không tích tay, còn mở, việc Sửa trên HRM');
  ok(it(S, 'lc:1:20261104:112').tich === 'tay' && it(S, 'lc:1:20261104:112').tt === 'mo' && it(S, 'lc:3:20261103:115').viec === 'bu', '2. thiếu giờ ra tích được; HRM có web không → việc Bù vào web');
  ok(it(S, 'ngx:50').ph.map((x) => x.i.k).join() === 'tru:50,phat:50' && it(S, 'ngx:50').dy.join() === 'dtru:50,dphat:50' && it(S, 'ngx:50').viec === 'phieu' && it(S, 'x2x:51').ph[0].i.k === 'x2:51',
    '3. phiếu nằm trên đúng dòng: nghỉ ↔ trừ + phạt cùng id, x2 ↔ phiếu x2 cùng id; khoá đồng ý tiền tố d');
  ok(p(S, 2).phLe.map((o) => o.i.k).join() === 'am:2:70:1' && p(S, 2).tc.length === 2 && p(S, 2).tc[0].dy[0] === 'dtc:2:20261110:61', '4. phiếu không gắn dòng (trừ âm tiền) đứng riêng; tiền ăn thông ca gom riêng để gập');
  ok(p(S, 4) && p(S, 4).items.length === 0 && p(S, 4).phLe.map((o) => o.i.k).join() === 'kt:9', '5. người chỉ có phiếu (khoản thêm tay) vẫn có khung; x2 ca tiền mặt không thành phiếu');
  ok(it(S, 'ngx:52').viec === 'duyet' && it(S, 'ngx:52').tich === 'tay', '6. nghỉ chưa duyệt → việc Duyệt trên web');
  ok(S.conLech === 3 && S.dem.viec.hrm === 3 && S.dem.viec.bu === 1 && S.dem.viec.phieu === 6 && S.dem.viec.duyet === 1 && S.conPhieu === 6,
    `7. đếm: còn lệch khoá file = thieu_hrm + thiếu giờ ra + HRM có web không; đếm việc ${JSON.stringify(S.dem.viec)} · ${S.conLech} · ${S.conPhieu}`);
  ok(p(S, 1).tt === 'mo' && p(S, 4).tt === 'mo' && VIEC.phieu === 'Lập phiếu trên HRM', '8. người còn dòng mở thì chưa xong'); }

{ const xong = new Set(['lc:1:20261103:111', 'lc:1:20261104:112', 'lc:1:20261105:117', 'tru:50', 'x2:51', 'kt:9', 'lc:3:20261103:115']);
  const S = danhDau(SC0(), P, T(), xong, nguoi);
  ok(it(S, 'lc:1:20261103:111').tt === 'mo' && it(S, 'lc:1:20261104:112').tt === 'vang' && it(S, 'lc:1:20261105:117').tt === 'xanh' && it(S, 'lc:3:20261103:115').tt === 'xanh',
    '9. dấu cũ "để nguyên" của HRM không có ca bị bỏ qua; thiếu giờ ra đã tích → vàng; ít giờ / HRM có web không tích → xanh');
  ok(it(S, 'ngx:50').tt === 'mo' && it(S, 'x2x:51').tt === 'mo' && p(S, 4).phLe[0].tt === 'mo', '10. dấu cũ "đã làm trên HRM" (tru: / x2: / kt:) không tính là đồng ý lập phiếu');
  ok(S.conLech === 1, `11. dòng vàng không khoá file; còn lệch = 1 (${S.conLech})`); }

{ const xong = new Set(['dtru:50', 'dx2:51', 'dkt:9', 'dtc:2:20261110:61']);
  const S = danhDau(SC0(), P, T({ 'x2:51': 'co' }), xong, nguoi);
  ok(it(S, 'ngx:50').tt === 'mo', '12. dòng nghỉ có hai phiếu, mới đồng ý một → còn mở');
  ok(it(S, 'x2x:51').tt === 'xanh' && it(S, 'x2x:51').viec === '' && p(S, 4).phLe[0].tt === 'vang' && p(S, 2).tc.map((o) => o.tt).join() === 'vang,mo',
    '13. HRM đã có phiếu → xanh; đã đồng ý, HRM chưa có → vàng; thông ca tích từng phiếu'); }

{ const xong = new Set(['dtru:50', 'dphat:50', 'dx2:51', 'dam:2:70:1', 'dtc:2:20261110:61', 'dtc:2:20261110:62']);
  const S = danhDau(SC0(), P, T({ 'tru:50': 'co', 'phat:50': 'co', 'x2:51': 'co', 'am:2:70:1': 'co', 'tc:2:20261110:61': 'co', 'tc:2:20261110:62': 'co' }), xong, nguoi);
  ok(p(S, 2).tt === 'xong' && p(S, 2).n === 5 && p(S, 2).nx === 5, `14. mọi dòng / phiếu của người đã xanh → người xong (${p(S, 2).nx}/${p(S, 2).n})`);
  const S2 = danhDau(SC0(), P, T({ 'tru:50': 'co', 'phat:50': 'co', 'x2:51': 'co', 'am:2:70:1': 'co' }), xong, nguoi);
  ok(p(S2, 2).tt === 'vang', '15. còn phiếu vàng chờ file, không còn dòng mở → người vàng'); }

// dòng đã khớp: nhớ khi tải file mới, hiện xanh thay vì biến mất (spec mục 8)
{ const cu = SC0(), moi = { dem: {}, lech: [{ e: 1, code: 'NV01', name: 'Một', items: [D('lc:1:20261105:117', 'gio_it', { d: '2026-11-05' })] }] };
  const kh = nhoKhop(cu, moi, new Set(['lc:1:20261104:112']));
  ok(kh.join() === 'kh:1:20261103:111,kh:3:20261103:115', `16. nhoKhop: dòng lc có ở lần trước, mất ở lần mới, chưa tích → khoá kh: (${kh})`);
  ok(JSON.stringify(giaiKhoa('kh:1:20261103:111')) === JSON.stringify({ e: 1, d: '2026-11-03', cs: 'LHP', ca: 'Sáng', nhom: 1, k: 'lc:1:20261103:111' }) && giaiKhoa('lc:7:20261130:1432').cs === 'LL' && giaiKhoa('lc:7:20261130:1432').ca === 'Tối' && giaiKhoa('lc:7:20261130:1432').nhom === 2 && giaiKhoa('ngx:5') === null,
    '17. giaiKhoa đọc ngược người, ngày, cơ sở, ca, nhóm lệch (kể cả số trùng +1000)');
  const S = danhDau(moi, { hrm: [], tm: [] }, new Map(), new Set(['kh:1:20261103:111', 'lc:1:20261104:112', 'kh:5:20261106:233', 'lc:1:20261105:117']), nguoi);
  ok(p(S, 1).cu.map((g) => g.k).join() === 'lc:1:20261103:111,lc:1:20261104:112' && p(S, 1).tt === 'xong' && p(S, 1).n === 3,
    '18. dòng đã khớp (kh: đã nhớ hoặc lc: đã tích mà file mới không còn) hiện trong khung người, xanh; dòng còn đó không tính hai lần');
  ok(p(S, 5) && p(S, 5).name === 'Năm' && p(S, 5).items.length === 0 && p(S, 5).cu.length === 1 && p(S, 5).tt === 'xong', '19. người chỉ còn dòng đã khớp: vẫn có khung xanh, tên lấy từ Bảng công'); }

ok(danhDau(null, P, new Map()) === null, '20. chưa so ca được: không lỗi');
{ const cu = { dem: {}, lech: [{ e: 1, code: 'NV01', name: 'Một', items: [D('lc:1:20261105:117', 'gio_it'), D('lc:1:20261106:119', 'quen_phat')] }] }, moi = { dem: {}, lech: [] };
  ok(nhoKhop(cu, moi).length === 0, '21. nhoKhop chỉ nhớ dòng chặn file — dòng giờ lệch / HRM đang phạt mất đi thì không ghi "đã khớp"'); }
{ const S = SC0(); it(S, 'ngx:50').ng.muc = [{ loai: 'tru', phieu: 'chua' }, { loai: 'phat', phieu: 'hrm_tu' }];
  const tu = hrmTuPhat(S), S2 = danhDau(S, P, T({ 'phat:50': 'co' }), new Set(['dtru:50']), nguoi);
  ok(tu.size === 1 && tu.has('phat:50') && hrmTuPhat(SC0()).size === 0 && hrmTuPhat(null).size === 0, '22. hrmTuPhat: lấy khoá phiếu phạt mà HRM đã tự phạt');
  ok(it(S2, 'ngx:50').tt === 'mo' && it(S2, 'ngx:50').viec === 'phieu' && it(S2, 'ngx:50').p2?.chon === '' && it(S2, 'ngx:50').p2.id === 50, '23. (10/12) HRM tự phạt + web cũng phạt: dòng còn mở (đỏ) tới khi chọn giữ phạt bên nào');
  const S3 = SC0(); it(S3, 'ngx:50').ng.muc = [{ loai: 'tru', phieu: 'chua' }, { loai: 'phat', phieu: 'hrm_tu', tien: 200000, hrmTien: 200000 }];
  const x3 = new Set(['dtru:50', 'phq:50']); danhDau(S3, P, T({ 'phat:50': 'co' }), x3, nguoi);
  ok(it(S3, 'ngx:50').tt === 'vang' && it(S3, 'ngx:50').p2.chon === 'hrm' && hrmTuPhat(S3, x3).has('phat:50'), '23b. chọn Giữ phạt của HRM: phiếu phạt web không vào file, dòng theo phiếu trừ (vàng)');
  const S4 = SC0(); it(S4, 'ngx:50').ng.muc = [{ loai: 'tru', phieu: 'chua' }, { loai: 'phat', phieu: 'hrm_tu' }];
  const x4 = new Set(['dtru:50', 'phw:50']); danhDau(S4, P, T(), x4, nguoi);
  ok(hrmTuPhat(S4, x4).size === 0 && it(S4, 'ngx:50').p2.chon === 'web' && it(S4, 'ngx:50').tt === 'mo' && it(S4, 'ngx:50').dy.includes('dphat:50'), '23c. chọn Giữ phạt của web: phiếu phạt web vào file như thường, còn chờ tích đồng ý phạt'); }
{ const S = SC0(); S.lech[0].items.push(D('lc:1:20261106:313', 'khac_cs', { d: '2026-11-06', theoHrm: true, mot: true }), D('lc:1:20261107:117', 'gio_it', { d: '2026-11-07', theoHrm: true }));
  danhDau(S, P, T(), new Set(['lc:1:20261107:117']), nguoi);
  ok(it(S, 'lc:1:20261106:313').tt === 'mo' && it(S, 'lc:1:20261106:313').viec === 'theo' && it(S, 'lc:1:20261107:117').tt === 'xanh' && S.dem.viec.theo === 1, `26. ca có chấm công HRM: việc "Lấy theo HRM", tích là xanh (không chờ file) (${JSON.stringify(S.dem.viec)})`); }
{ const bu = [{ k: 'lc:5:20261106:3', r: 900, e: 5, d: '2026-11-06', ca: 'Tối', cs: 'ĐK', in: '18:00', out: '22:00', boi: 'Chủ', luc: '2026-12-10 09:00:00', con: true }, { k: 'lc:3:20261103:115', r: 901, e: 3, ca: 'Sáng', cs: 'LHP' }];
  const S = danhDau(SC0(), P, T(), new Set(['lc:5:20261106:3']), nguoi, bu), g = p(S, 5)?.cu || [];
  ok(g.length === 1 && g[0].bu?.r === 900 && g[0].cs === 'ĐK' && g[0].ca === 'Tối' && p(S, 5).tt === 'xong', `24. ca đã bù (không còn lệch): một dòng "đã bù" trong khung người, kèm cơ sở / ca, không lặp với dấu tích (${JSON.stringify(g)})`);
  ok(it(S, 'lc:3:20261103:115') && !(p(S, 3).cu || []).length, '25. dòng bù mà bước so ca vẫn còn lệch: không thêm dòng "đã bù" trùng'); }
console.log(hong.length ? `HỎNG ${hong.length}/${n}:\n- ${hong.join('\n- ')}` : `ĐẠT ${n}/${n}`);
if (hong.length) process.exit(1);
