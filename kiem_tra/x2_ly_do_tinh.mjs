// x2 luôn có lý do — web tự ghi (anh Tiến 30/12/2026). Chạy: jsc -m kiem_tra/x2_ly_do_tinh.mjs
import { lyDoX2, lyNgan } from '../docs/js/x2_ly_do_tinh.js';
let n = 0, h = 0; const ok = (c, m) => { n++; if (!c) { h++; print('HỎNG: ' + m); } };
ok(lyDoX2({ nghi: 'Hoàng', ly: 'bo_ca' }) === 'làm hộ Hoàng (bỏ ca)', 'L1 bỏ ca');
ok(lyDoX2({ nghi: 'Hoàng', ly: 'nho_ql' }) === 'làm hộ Hoàng (nhờ QL tìm)', 'L2 nhờ QL tìm');
ok(lyDoX2({ nghi: 'Hoàng', ly: 'tu_tim' }) === 'làm hộ Hoàng (tự tìm người thay)', 'L3 tự tìm');
ok(lyDoX2({ nghi: 'Hoàng', ly: 'ma_chay' }) === 'làm hộ Hoàng (QL cho nghỉ)', 'L4 QL cho nghỉ');
ok(lyDoX2({}) === 'QL yêu cầu làm thêm' && lyDoX2({ nghi: '', ly: 'thieu_lich' }) === 'QL yêu cầu làm thêm' && lyDoX2({ nghi: 'X', ly: 'thieu_lich' }) === 'QL yêu cầu làm thêm', 'L5 không thay ai');
ok(lyDoX2({ nghi: 'Hoàng' }) === 'làm hộ Hoàng (chưa chọn lý do nghỉ)', 'L6 chưa chọn lý do');
ok(lyDoX2({ nghi: 'Hoàng', lyLabel: 'Nhờ QL tìm (trừ cả ca)' }) === 'làm hộ Hoàng (nhờ QL tìm)', 'L7 theo chữ, bỏ ngoặc');
ok(lyDoX2({ nghi: 'Hoàng', ly: 'bo_ca', quanCu: true }) === 'làm hộ Hoàng ở quán cũ (bỏ ca)', 'L8 quán cũ');
ok(lyNgan('', 'Việc riêng') === 'việc riêng', 'L9 lý do lạ: chữ thường');
ok(lyDoX2({ nghi: 'Hoàng', ly: 'nghi_han' }) === 'làm hộ Hoàng (nghỉ hẳn)', 'L10 nghỉ hẳn (30/12)');
print(h ? `HỎNG ${h}/${n}` : `ĐẠT ${n}/${n}`); if (h) throw new Error('BÀI THỬ HỎNG');
