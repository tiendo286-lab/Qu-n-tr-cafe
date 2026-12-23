// So "số đỏ Việc" của máy chủ (app_viec_dem, tệp 348) với đúng cách hai trang đếm, cho TỪNG tài khoản trên bản sao số thật.
// Chuẩn bị số liệu: xem đầu tệp kiem_tra/viec_dem_348_lay.sql. Chạy: jsc -m kiem_tra/viec_dem_348.mjs
//   hom_nay phải = số dòng collectWork trả về (trang Việc hôm nay › Việc của tôi), cùng cách trang chuẩn bị nguồn (docs/js/pages/hom_nay.js);
//   viec    phải = việc Bảng phân công + Giao việc riêng + phiếu đào tạo (trang Việc của tôi › Đang mở).
import { collectWork } from '../docs/js/hom_nay_viec.js';
const all = JSON.parse(read('kiem_tra/_tam/viec_dem_that.json'));
const H = { jobName: () => '', pcDue: () => null, gvDue: () => null, rstate: () => 1, curStep: () => null };   // chỉ đếm dòng, không cần nhãn / hạn
const bad = []; let doi = 0, coTodo = 0, coPc = 0;
for (const A of all) {
  const pc = A.nv ? A.pc : { tasks: [], gv: [], watch: [] };
  const todo = A.todo ? (A.todo.items || []).filter((x) => x.key !== 'sao_luu_hong') : null;
  const W = collectWork({ now: '2026-01-01 00:00:00', pc, training: A.training, ka: A.emp ? A.ka : [], todo, today: A.today, more: A.more }, H);
  const viec = A.nv ? (pc?.tasks || []).length + (pc?.gv || []).length + (A.training?.rows || []).length : 0;
  if (!A.dem || !A.dem0 || A.dem0.viec !== viec || A.dem0.hom_nay !== null || A.dem.hom_nay !== W.items.length || A.dem.viec !== viec) bad.push(`tk ${A.id} (${A.role}): máy chủ ${JSON.stringify(A.dem)} — trang Hôm nay ${W.items.length}, trang Việc ${viec}`);
  if (A.nv && Number(A.cu) !== viec) doi++;
  if (W.items.some((x) => x.key.startsWith('todo:'))) coTodo++;
  if (W.items.some((x) => x.key.startsWith('pc:'))) coPc++;
  if (A.todo == null || A.today == null || A.more == null || A.training == null || (A.nv && A.pc == null)) bad.push(`tk ${A.id} (${A.role}): có nguồn không lấy được trên bản sao — chưa so đủ`);
}
print(`Soát ${all.length} tài khoản: ${coPc} người có việc Bảng phân công, ${coTodo} người có dòng hồ sơ cần làm; ${doi} người số đỏ Việc CŨ khác số trang đang hiện.`);
bad.forEach((x) => print('  LỆCH ' + x));
print(bad.length || !all.length ? `HỎNG: ${bad.length} chỗ lệch` : 'ĐẠT: số đỏ khớp cả hai trang ở mọi tài khoản');
if (bad.length || !all.length) throw new Error('lệch');
