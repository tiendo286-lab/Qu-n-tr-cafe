// Bài thử các phép dùng chung còn lại của docs/js/bang_cong_hrm_ca_tinh.js — ghép một dòng HRM với ca trên web
// (Bảng lương theo ngày, Đối soát lương HRM tuần, khoá "Bù vào web"). Chạy: node kiem_tra/bang_cong_hrm_ca_tinh.mjs
// 17/12/2026: phép "So ca với HRM" của trang Bảng công cũ (soCaHrm, docChamCongHrm) đã bỏ vì không trang nào dùng —
// bài thử cũ của nó ở tai_lieu/luu_tru/ma_da_bo_2026-12-17/kiem_tra/; các ý dưới giữ lại phần bài cũ kiểm các phép này.
import './_dem_jsc.js';   // jsc không có console / process
import { CA_SO, CS_SO, GIO_LECH, PS_NGAN, khungThat, phuCa, psNgan } from '../docs/js/bang_cong_hrm_ca_tinh.js';

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const ds = (a) => (a || []).join(',');
// một dòng HRM đã đọc (docLuongHrm().ca): tên ca, khung giờ, ca phát sinh, giờ vào / ra, số giờ
const h = (tenCa, tg, o = {}) => ({ tenCa, tg, ps: tenCa === 'Ca phát sinh', vao: '', ra: '', gio: 0, ...o });

// 1–4. ca thường: theo tên ca
ok(ds(phuCa(h('Ca Sáng', '06:45 - 12:30'))) === 'Sáng', '1. "Ca Sáng" ứng ca Sáng');
ok(ds(phuCa(h('Ca chiều', '12:30 - 17:30'))) === 'Chiều', '2. "Ca chiều" ứng ca Chiều');
ok(ds(phuCa(h('Ca tối', '17:30 - 23:00'))) === 'Tối', '3. "Ca tối" ứng ca Tối');
ok(ds(phuCa(h('Ca sáng ', '07:45 - 13:00'))) === 'Sáng', '4. tên thừa dấu cách, khung lệch giờ chuẩn: vẫn theo tên');
// 5–7. Full time: theo khung giờ, phủ một ca khi trùng từ 2 tiếng
ok(ds(phuCa(h('Full time ca tối', '15:00 - 23:00'))) === 'Chiều,Tối', `5. "Full time ca tối" 15:00–23:00 ứng cả ca Chiều lẫn ca Tối (${ds(phuCa(h('Full time ca tối', '15:00 - 23:00')))})`);
ok(ds(phuCa(h('FULL TIME CA TỐI', '15:00 - 23:00'))) === 'Chiều,Tối', '6. chữ hoa cũng nhận là Full time');
ok(ds(phuCa(h('Full time ca sáng', '06:45 - 15:00'))) === 'Sáng,Chiều', '7. "Full time ca sáng" 06:45–15:00 ứng ca Sáng + ca Chiều');
// 8–10. ca phát sinh dài: theo khung giờ
ok(ds(phuCa(h('Ca phát sinh', '13:00 - 17:00', { vao: '13:00', ra: '17:00', gio: 4 }))) === 'Chiều', '8. ca phát sinh 13:00–17:00 ứng ca Chiều');
ok(ds(phuCa(h('Ca phát sinh', '12:00 - 13:30', { vao: '12:00', ra: '13:30', gio: 1.5 }))) === 'Chiều', '9. trùng dưới 2 tiếng với mọi ca: lấy ca trùng nhiều nhất');
ok(ds(phuCa(h('Ca phát sinh', '22:00 - 01:00', { vao: '22:00', ra: '01:00', gio: 3 }))) === 'Tối', '10. ca qua nửa đêm: ứng ca Tối');
ok(phuCa(h('Ca gãy', '')).length === 0, '11. tên lạ, không có khung giờ: không ứng ca nào');
// 12–15. ca phát sinh rất ngắn (không đem so)
ok(psNgan(h('Ca Sáng', '06:45 - 12:30')) === false, '12. ca thường không phải ca phát sinh ngắn');
ok(psNgan(h('Ca phát sinh', '06:24 - 06:45', { vao: '06:24', ra: '06:45', gio: 0.3 })) === true, '13. ca phát sinh 21 phút (bấm vào sớm trước ca): rất ngắn');
ok(psNgan(h('Ca phát sinh', '17:00 - 18:00', { vao: '17:00', ra: '18:00', gio: 1 })) === true, '14. đúng 1 tiếng vẫn là rất ngắn');
ok(psNgan(h('Ca phát sinh', '17:00 - 18:01', { vao: '17:00', ra: '18:01', gio: 1.02 })) === false, '15. quá 1 tiếng: đem so');
// 16–18. (lỗi anh Tiến báo 10/12: "thêm ca rồi vẫn k hiện") ca phát sinh thêm / sửa tay trên HRM: cột khung giờ chỉ là phần lố
// "12:30 - 12:46" trong khi chấm công đã sửa thành 12:30–14:30 và HRM trả 2 giờ → lấy theo giờ vào – ra (bài cũ ý 72–73)
{ const P = h('Ca phát sinh', '12:30 - 12:46', { vao: '12:30', ra: '14:30', gio: 2 });
  ok(ds(khungThat(P)) === '750,870' && psNgan(P) === false, `16. ca thêm tay: khung theo giờ vào – ra, không bị coi là ca rất ngắn (${ds(khungThat(P))})`);
  ok(ds(phuCa(P)) === 'Chiều', '17. ca thêm tay 12:30–14:30 ứng ca Chiều'); }
ok(psNgan(h('Ca phát sinh', '12:30 - 12:46', { vao: '12:30', ra: '12:46', gio: 0.27 })) === true, '18. khung lố mà chấm công cũng ngắn: vẫn là ca rất ngắn');
ok(psNgan(h('Ca phát sinh', '', { gio: 0.5 })) === true && psNgan(h('Ca phát sinh', '', { gio: 2 })) === false, '19. không đọc được khung giờ: theo số giờ');
// 20–21. hằng số dùng chung — đổi là lệch khoá đã lưu trên máy chủ (khoá "Bù vào web" lc:<nv>:<ngày>:<cơ sở×100 + ca×10 + 5>) và ngưỡng báo lệch giờ
ok(GIO_LECH === 30 && PS_NGAN === 60, '20. ngưỡng: lệch giờ từ 30 phút, ca phát sinh không quá 60 phút');
ok(JSON.stringify(CS_SO) === JSON.stringify({ LHP: 1, 'ĐK': 2, HS: 3, LL: 4, LLB: 5 }) && JSON.stringify(CA_SO) === JSON.stringify({ 'Sáng': 1, 'Chiều': 2, 'Tối': 3 }), '21. số cơ sở / số ca của khoá dòng không đổi');

console.log(hong.length ? `HỎNG ${hong.length}/${n}:\n- ${hong.join('\n- ')}` : `ĐẠT ${n}/${n}`);
process.exit(hong.length ? 1 : 0);
