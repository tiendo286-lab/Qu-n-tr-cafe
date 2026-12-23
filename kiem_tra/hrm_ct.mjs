// Bài thử docs/js/hrm_ct.js — dòng chi tiết HRM của một ca (khung Máy sửa trên HRM + Bảng lương theo ngày, anh Tiến chốt 16/12/2026).
// Chạy: node kiem_tra/hrm_ct.mjs
import './_dem_jsc.js';   // jsc không có console / process
import { ctCss, ctHrm } from '../docs/js/hrm_ct.js';
// html`` trả { [Symbol raw]: chuỗi } — lấy chuỗi qua symbol (ui.js nạp kèm ?v= nên không so được với bản ui.js nạp ở đây)
const str = (h) => { const k = Object.getOwnPropertySymbols(h || {})[0]; return k ? h[k] : String(h ?? ''); };

let n = 0; const hong = [];
const ok = (c, m) => { n += 1; if (!c) hong.push(m); };
const chu = (h) => str(ctHrm(h)).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// 1. ca tự chấm công, đi muộn
{ const h = { ten: 'Ca Sáng', tg: '06:45 - 12:30', ps: false, vao: '07:01', ra: '12:30', pc: 0, qi: 0, qo: 0, luong: 109600, thuc: 99600, muc: 20000,
    ct: { muon: 16, pMuon: 10000, nguon: 'Nhân viên tự chấm công' } }, t = chu(h);
  ok(/Ca Sáng · lịch 06:45–12:30/.test(t) && /đi muộn 16 phút/.test(t) && /phạt đi muộn 10\.000đ/.test(t) && /thực nhận 99\.600đ/.test(t) && /tự chấm công/.test(t)
    && !/Nhân viên tự chấm công/.test(t) && !/đã sửa/.test(t) && !/ca phát sinh/.test(t), `1. ca tự chấm công: lịch ca, đi muộn, phạt đi muộn, thực nhận (${t})`);
  ok(!/wifi|lương cơ bản|20\.000đ\/giờ|20\.000 ?đ ?\/ ?giờ/i.test(t), `2. không hiện wifi, lương cơ bản, lương giờ (${t})`); }

// 2. ca phát sinh, quản lý bổ sung + sửa cùng một người cùng ngày, giờ sửa trùng giờ hiện tại
{ const h = { ten: 'Ca tối', tg: '17:30 - 23:00', ps: true, vao: '17:30', ra: '21:55', pc: 10000, qi: 0, qo: 20000, luong: 88400, thuc: 13400,
    ct: { som: 65, pSom: 15000, pGv: 50000, nguon: 'Quản lý bổ sung chấm công - Nhân viên quên checkout', suaBoi: 'Quản Lý Ba', suaNgay: '05/11/2026', bsBoi: 'Quản Lý Ba', bsNgay: '05/11/2026',
      vaoSua: '17:30', raSua: '21:55', lyDo: 'quên bấm ra\nđã báo', ghiChu: 'quên bấm ra\nđã báo' } }, t = chu(h), s = str(ctHrm(h));
  ok(/ca phát sinh/.test(t) && /về sớm 1 giờ 5 phút/.test(t) && /phạt về sớm 15\.000đ/.test(t) && /phạt quên check-out 20\.000đ/.test(t) && /phạt không hoàn thành giao việc 50\.000đ/.test(t)
    && /phụ cấp ca 10\.000đ/.test(t) && /thực nhận 13\.400đ/.test(t) && /Quản lý bổ sung chấm công - Nhân viên quên checkout/.test(t), `3. ca phát sinh, về sớm, từng loại phạt, phụ cấp, nguồn quản lý bổ sung (${t})`);
  ok(/đã sửa/.test(t) && /Quản Lý Ba bổ sung, sửa 05\/11/.test(t) && !/giờ sửa/.test(t) && /lý do: quên bấm ra — đã báo/.test(t) && !/ghi chú:/.test(t) && /class="bln-tag sua"/.test(s),
    `4. nhãn đã sửa: một người bổ sung + sửa cùng ngày gộp một câu; giờ sửa trùng thì không ghi; ghi chú trùng lý do không ghi lại (${t})`); }

// 3. hai người khác nhau, giờ sửa khác giờ hiện tại, ghi chú khác lý do, thoát ký tự
{ const h = { ten: 'Ca chiều', tg: '12:30 - 17:30', ps: false, vao: '12:31', ra: '17:35', pc: 0, qi: 20000, qo: 0, luong: null, thuc: 0,
    ct: { bsBoi: 'Người Bổ Sung', bsNgay: '05/11/2026', suaBoi: 'Người Sửa', suaNgay: '06/11/2026', vaoSua: '12:30', raSua: '17:30', lyDo: '<b>quên</b> vào', ghiChu: 'làm hộ ca' } }, t = chu(h), s = str(ctHrm(h));
  ok(/Người Bổ Sung bổ sung 05\/11/.test(t) && /Người Sửa sửa 06\/11/.test(t) && /giờ sửa 12:30–17:30/.test(t) && /ghi chú: làm hộ ca/.test(t) && /phạt quên check-in 20\.000đ/.test(t),
    `5. hai người bổ sung / sửa, giờ sửa khác giờ hiện tại, ghi chú khác lý do (${t})`);
  ok(/&lt;b&gt;quên&lt;\/b&gt;/.test(s) && !/<b>quên<\/b>/.test(s) && !/thực nhận/.test(t), `6. chữ từ file HRM được thoát ký tự; không có lương (lương tháng) thì không ghi thực nhận (${s.slice(0, 200)})`); }

// 4. file cũ / thiếu chi tiết
{ const t = chu({ ten: 'Ca Sáng', tg: '', vao: '06:44', ra: '12:31', luong: 115000, thuc: 115000 });
  ok(/^Ca Sáng · thực nhận 115\.000đ$/.test(t), `7. không có ct, không có lịch: chỉ tên ca + thực nhận (${t})`);
  ok(/(^|\n)#x \.hct\{/.test(ctCss('#x')) && /\.bln-tag\.sua/.test(ctCss('#x')), '8. CSS theo khung của từng trang'); }

console.log(hong.length ? `HỎNG ${hong.length}/${n}:\n- ${hong.join('\n- ')}` : `ĐẠT ${n}/${n} ý`);
process.exit(hong.length ? 1 : 0);
