// Bảng công › thẻ "Việc cần làm trên HRM" › Bước 1 "So ca với HRM" (anh Tiến chốt 09/12/2026): phần HIỂN THỊ.
// 09/12 anh đổi: mỗi dòng là một ca đặt HAI BÊN cạnh nhau (Web ghi gì · HRM ghi gì · lệch chỗ nào) để anh kiểm tra trước; lệch giờ từ 30 phút cũng hiện (không khoá).
// Phép so ở bang_cong_hrm_ca_tinh.js; nối file, tích "Đã xem, để nguyên" và khoá file phiếu ở bang_cong_hrm.js.
import { dmy } from './tien.js?v=2026.12.09.15';
import { html } from './ui.js?v=2026.12.09.15';

export const KIEU = { thieu_hrm: ['Thêm công', 'tru'], quen_cc: ['Quên chấm công', 'tru'], doi_quan: ['Đổi quán', 'tru'], thieu_ra: ['Thiếu giờ ra', 'tru'], khac_cs: ['Khác chi nhánh', 'info'], khac_ca: ['Khác ca', 'info'],
  thua_hrm: ['HRM có, web không', 'canh'], tm_trung: ['Tiền mặt + HRM', 'canh'], gio_it: ['HRM ít giờ hơn', 'canh'], gio_nhieu: ['HRM nhiều giờ hơn', 'info'],
  quen_phat: ['HRM đang phạt', 'tru'], khoan: ['Khoản nhập tay', 'info'],
  nghi: ['Nghỉ có trừ / phạt', 'tru'], nghi_cd: ['Nghỉ chưa duyệt', 'canh'], nghi_cong: ['Nghỉ mà HRM có công', 'tru'], x2: ['Được x2', 'ok'] };
const DEM = { thieu_hrm: 'web có, HRM chưa có', quen_cc: 'HRM có ca, quên chấm công', doi_quan: 'lịch quán này, làm quán khác', thieu_ra: 'HRM thiếu giờ ra', khac_cs: 'khác chi nhánh', khac_ca: 'khác ca', thua_hrm: 'HRM có, web không ghi', tm_trung: 'ca tiền mặt mà HRM cũng có', gio_it: 'HRM ít giờ hơn web', gio_nhieu: 'HRM nhiều giờ hơn web', quen_phat: 'HRM xếp ca không chấm công, web không đi làm' };

// Khung cố định: ô chọn file Báo cáo lương (dùng chung cho Bước 1 và Bước 2) + ô chọn file Bảng chấm công (không bắt buộc — anh Tiến chọn 09/12)
export const soCaKhung = (ml) => html`<div id="bch-sc" class="stack" style="gap:8px">
    <h3 style="margin:0">Bước 1 — Đối soát chấm công web ↔ HRM</h3>
    <label class="bch-xb"><strong>File "Báo cáo lương" tháng ${ml} xuất từ HRM</strong>
      <span class="st-meta">Web đặt từng ca trên web cạnh ca trên HRM và chỉ hiện chỗ lệch: thiếu ca, thiếu giờ ra, khác chi nhánh / ca, HRM ít giờ hơn web từ 1 tiếng (lệch giờ nhỏ hơn gập ở cuối bảng). File này cũng dùng để tính tiền phiếu ở Bước 2. Chọn xong web lưu lại: máy nào mở cũng thấy bảng đối soát, không phải chọn lại. Sửa trên HRM xong thì chọn file mới — web bỏ file cũ, dùng file mới.</span>
      <input type="file" id="bch-fl" accept=".xlsx,.xls"></label>
    <label class="bch-xb"><strong>File "Bảng chấm công" tháng ${ml} xuất từ HRM <span class="st-meta">(không bắt buộc)</span></strong>
      <span class="st-meta">Chọn thêm để web chỉ rõ: ca nào HRM đã xếp nhưng quên chấm công (chỉ cần bổ sung chấm công), ca nào HRM chưa xếp (phải thêm ca). Có nhiều file thì chọn tất cả một lúc.</span>
      <input type="file" id="bch-fc" accept=".xlsx,.xls" multiple></label>
    <div id="bch-cc-kq"></div>
    <div id="bch-nho"></div>
    <div id="bch-sc-kq" class="stack" style="gap:8px"></div></div>`;

// ---- Nghỉ (trừ lương / phạt) và x2 (bang_cong_hrm_nghi_tinh.js): nằm NGAY TRONG khung từng nhân viên — anh Tiến 09/12:
// "thêm vào cùng phần bên trên, kiểm tra từng nhân viên 1 là xong, k tách riêng ra". Có ô tích "đã xem" như dòng lệch; không khoá file phiếu.
const vnd = (n) => (Number(n) || 0).toLocaleString('vi-VN');
const gioChu = (n) => (Number(n) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const CONG = { co: (h) => `Vẫn có công: ${h.ten}, vào ${h.vao || '?'} – ra ${h.ra}`, thieu_ra: (h) => `Có giờ vào ${h.vao}, thiếu giờ ra`, quen: () => 'Có lịch, không chấm công', khong: () => 'Không có công ca này', khong_ro: () => '' };
const phieuChu = (m) => (m.phieu === 'hrm_tu' ? `HRM đã tự phạt quên chấm công${m.hrmTien ? ` ${vnd(m.hrmTien)}đ` : ''}${m.hrmTien && m.tien != null && m.hrmTien !== m.tien ? ` — khác mức web (${vnd(m.tien)}đ)` : ' — không cần lập phiếu phạt'}` : m.phieu === 'co' ? `Đã có phiếu trừ ${vnd(m.tien)}đ` : m.phieu === 'chua' ? `Chưa có phiếu trừ ${vnd(m.tien)}đ` : m.phieu === 'khac' ? `Có phiếu trừ cùng ngày ${vnd(m.khacTien)}đ — khác số tiền (web ${vnd(m.tien)}đ)`
  : m.phieu === 'tm' ? 'Trả lương tiền mặt — không lập phiếu trên HRM' : m.tien == null ? 'Chưa tính được tiền trừ (không có lương giờ người thay trong file HRM)' : '');
const CONG_X2 = { co: (h) => `Có công: ${h.ten}, vào ${h.vao || '?'} – ra ${h.ra}`, thieu_ra: (h) => `Có giờ vào ${h.vao}, thiếu giờ ra — HRM tính 0 giờ`, quen: () => 'Có lịch, chưa chấm công', khong: () => 'Không có công ca này', khong_ro: () => '' };
const x2Phieu = (i) => (i.phieu === 'co' ? `Đã có phiếu cộng ${vnd(i.tien)}đ` : i.phieu === 'chua' ? `Chưa có phiếu cộng ${vnd(i.tien)}đ` : i.phieu === 'khac' ? `Có phiếu cộng cùng ngày ${vnd(i.khacTien)}đ — khác số tiền (web ${vnd(i.tien)}đ)`
  : i.phieu === 'tm' ? 'Trả tiền mặt — không lập phiếu trên HRM' : i.tien == null ? 'Chưa tính được tiền x2 (không có lương giờ trong file HRM)' : '');
// ba ô Web | HRM | lệch của một ca NGHỈ (i = dòng của soNghiHrm; nhom = tru | chua | khong; ten = ghi thêm mã – tên khi đứng ngoài khung người)
const nghiO = (i, nhom, ten = false) => html`<span class="bch-c bch-w"><span class="bch-nh">Web</span><strong>${ten ? `${i.code} – ${i.name} · ` : ''}${i.cs} · ${i.ca}</strong><span>Nghỉ: ${i.lyDo}${i.thay ? ` · thay: ${i.thay}` : ''}</span>
      ${i.x2 ? html`<span class="bch-x2g">Người thay được x2 ${gioChu(i.x2.gio)} giờ — ${i.x2.chiu === 'nguoi_nghi' ? 'trừ vào người nghỉ' : 'quán chịu'}</span>` : ''}
      ${i.muc.map((m) => html`<strong class="bch-mt">${m.loai === 'phat' ? 'Phạt' : 'Trừ'} ${m.tien == null ? '' : `${vnd(m.tien)}đ`}${m.vi ? ` (${m.vi})` : ''}</strong>`)}${i.gioTru ? html`<span class="st-meta">web trừ ${i.gioTru} giờ công</span>` : ''}</span>
    <span class="bch-c bch-h"><span class="bch-nh">HRM</span>${CONG[i.hrm.cong](i.hrm) ? html`<span>${CONG[i.hrm.cong](i.hrm)}</span>` : ''}
      ${i.muc.map((m) => (phieuChu(m) ? html`<span>${phieuChu(m)}</span>` : ''))}${(i.phieuKhac || []).length ? html`<span class="st-meta">Phiếu trừ khác của người này trong tháng: ${i.phieuKhac.map((p) => `${dmy(p.ngay).slice(0, 5)} ${vnd(p.tien)}đ`).join(' · ')}</span>` : ''}</span>
    <span class="bch-c bch-le">${nhom === 'chua' ? html`<span><span class="pill bch-canh">Nghỉ chưa duyệt</span></span><span class="bch-vi">Duyệt ở Duyệt theo buổi rồi mới biết có trừ / phạt không.</span>` : ''}
      ${i.lech.includes('co_cong') ? html`<span><span class="pill bch-tru">HRM vẫn có công</span></span><span class="bch-vi">Web ghi nghỉ ca này — xem lại bên nào đúng.</span>` : ''}
      ${i.lech.includes('thieu_phieu') ? html`<span><span class="pill bch-canh">Thiếu phiếu trừ</span></span>` : ''}
      ${i.lech.includes('khac_phat') ? html`<span><span class="pill bch-canh">Khác mức phạt</span></span><span class="bch-vi">HRM tự phạt khác số tiền web ghi — xem lại bên nào đúng.</span>` : ''}
      ${nhom !== 'chua' && !i.lech.length ? html`<span><span class="pill bch-ok">${i.muc.length ? 'Nghỉ có trừ / phạt — khớp' : 'Nghỉ không trừ'}</span></span>` : ''}</span>`;
// ba ô của một ca ĐƯỢC X2 (đứng trong khung của người LÀM)
const x2O = (i) => html`<span class="bch-c bch-w"><span class="bch-nh">Web</span><strong>${i.cs} · ${i.ca}</strong><span>${i.thayCho ? `Làm thay ${i.thayCho}` : 'Làm thêm'}${i.lyDo ? ` (${i.lyDo})` : ''}</span>
      <strong class="bch-x2g">x2 ${gioChu(i.gio)} giờ${i.tien != null ? ` = ${vnd(i.tien)}đ` : ''} — ${i.chiu === 'nguoi_nghi' ? 'trừ vào người nghỉ' : 'quán chịu'}</strong></span>
    <span class="bch-c bch-h"><span class="bch-nh">HRM</span>${CONG_X2[i.hrm.cong](i.hrm) ? html`<span>${CONG_X2[i.hrm.cong](i.hrm)}</span>` : ''}${x2Phieu(i) ? html`<span>${x2Phieu(i)}</span>` : ''}</span>
    <span class="bch-c bch-le">${!i.duyet ? html`<span><span class="pill bch-canh">x2 chưa duyệt</span></span>` : ''}
      ${i.lech.includes('thieu_cong') ? html`<span><span class="pill bch-tru">HRM chưa có công</span></span><span class="bch-vi">Được x2 nhưng HRM chưa có công ca này — chưa có lương ca, x2 cũng chưa có nền để cộng.</span>` : ''}
      ${i.lech.includes('thieu_phieu') ? html`<span><span class="pill bch-canh">Thiếu phiếu cộng</span></span>` : ''}
      ${i.duyet && !i.lech.length ? html`<span><span class="pill bch-ok">Được x2 — khớp</span></span>` : ''}</span>`;
// ca nghỉ không trừ không phạt (chỉ để dò, không tích)
const khongDong = (i, ten = false) => html`<div class="bch-kr bch-so" data-id="${i.id}"><span></span><span class="bch-ng">${dmy(i.d)}</span>${nghiO(i, 'khong', ten)}</div>`;
// dòng tổng về nghỉ / x2 (đặt trong đầu bảng)
const nghiDau = (R) => { const d = R.ng; if (!d) return '';
  const a = [d.tru + d.phat ? `${d.tru} khoản trừ lương · ${d.phat} khoản phạt — ${d.thieuPhieu ? `${d.thieuPhieu} khoản HRM chưa có phiếu` : 'HRM đã có đủ phiếu'}` : '', d.coCong ? `${d.coCong} ca web ghi nghỉ mà HRM vẫn có công` : '', d.chua ? `${d.chua} ca chưa duyệt` : '', d.khong ? `${d.khong} ca không trừ, không phạt` : ''].filter(Boolean);
  const b = d.x2 ? `${d.x2} ca${d.x2ThieuCong ? ` — ${d.x2ThieuCong} ca HRM chưa có công` : ''}${d.x2ThieuPhieu ? ` · ${d.x2ThieuPhieu} ca chưa có phiếu cộng` : ''}` : '';
  if (!a.length && !b) return '';
  return html`<div class="st-meta" id="bch-ng-so">${a.length ? html`<strong>Nghỉ:</strong> ${a.join(' · ')}. ` : ''}${b ? html`<strong>Được x2:</strong> ${b}. ` : ''}Các dòng nghỉ / x2 nằm ngay trong khung từng người bên dưới — để anh xem, không khoá file phiếu; xem rồi thì tích ô đầu dòng.</div>`; };

// Dòng đầu: còn bao nhiêu chỗ lệch + số đếm
export const soCaDau = (R) => html`${R.conLech
    ? html`<div class="alert warn" id="bch-sc-con"><strong>Còn ${R.conLech} chỗ lệch ca chưa xử lý.</strong> Anh sửa trên HRM rồi xuất lại Báo cáo lương và chọn lại — dòng đã sửa tự mất. Chỗ nào anh cố ý để nguyên thì tích ô đầu dòng. Hết lệch mới tải được file phiếu ở Bước 2.</div>`
    : html`<div class="alert ok" id="bch-sc-het"><strong>Ca trên HRM và trên web đã khớp.</strong>${R.tongCa ? ` (${R.tongCa} chỗ lệch anh đã xem, để nguyên.)` : ''} Anh làm tiếp Bước 2 được rồi.</div>`}
  ${R.conGio ? html`<div class="st-meta" id="bch-sc-gio"><strong>${R.conGio} ca HRM ít giờ hơn web từ 1 tiếng</strong> (hai bên đều có ca, HRM vào muộn hoặc ra sớm hơn) — để anh xem, không khoá file phiếu; xem rồi thì tích ô đầu dòng.</div>` : ''}
  <div class="st-meta" id="bch-sc-so">Web ${R.caWeb} ca · HRM ${R.caHrm} ca · khớp ${R.dem.khop}${Object.keys(DEM).filter((k) => R.dem[k]).map((k) => ` · ${DEM[k]} ${R.dem[k]}`)}</div>
  ${R.phatQ?.tong ? html`<div class="alert warn" id="bch-sc-phat"><strong>HRM đang tự phạt ${R.phatQ.tong} ca có lịch mà không chấm công${R.phatQ.tien ? ` — tổng ${vnd(R.phatQ.tien)}đ` : ''}.</strong>
      ${[R.phatQ.nghi ? `${R.phatQ.nghi} ca web ghi nghỉ, không phạt` : '', R.phatQ.khac ? `${R.phatQ.khac} ca web không có gì` : '', R.phatQ.lam ? `${R.phatQ.lam} ca web có đi làm (quên chấm công)` : '', R.phatQ.ngoai ? `${R.phatQ.ngoai} ca của mã chỉ có trên HRM (kê ở cuối bảng)` : '', R.phatQ.khop ? `${R.phatQ.khop} ca web cũng phạt bỏ ca (khớp)` : ''].filter(Boolean).join(' · ')}.
      Từng ca nằm trong khung người bên dưới, nhãn "HRM đang phạt" / "Quên chấm công" — anh xử lý trên HRM (xoá ca xếp thừa hoặc bổ sung chấm công) rồi xuất lại file.</div>` : ''}
  ${nghiDau(R)}
  ${!R.coCc && R.dem.thieu_hrm ? html`<div class="st-meta" id="bch-sc-goi">Muốn biết trong ${R.dem.thieu_hrm} ca "web có, HRM chưa có" ca nào HRM đã xếp sẵn, chỉ quên chấm công: chọn thêm file Bảng chấm công ở trên.</div>` : ''}`;

const oWeb = (w) => (w ? html`<span class="bch-c bch-w"><span class="bch-nh">Web</span><strong>${w.cs} · ${w.ca}</strong><span>${w.in ? `${w.in}–${w.out || '?'}` : 'có đi làm'}${w.tm ? ' · trả tiền mặt' : ''}</span>${w.lich ? html`<strong class="bch-dq">Lịch ở ${w.lich}, về ${w.cs} làm</strong>` : ''}</span>`
  : html`<span class="bch-c bch-w bch-0"><span class="bch-nh">Web</span><span>không ghi đi làm</span></span>`);
const oHrm = (h) => (h ? html`<span class="bch-c bch-h"><span class="bch-nh">HRM</span><strong>${h.cs} · ${h.ten}</strong><span>${h.quen ? 'có lịch, chưa chấm công' : `vào ${h.vao || '?'} – ra ${h.ra || '?'}`}</span></span>`
  : html`<span class="bch-c bch-h bch-0"><span class="bch-nh">HRM</span><span>không có ca</span></span>`);
// ô Web của dòng "HRM đang phạt" khi web ghi NGHỈ ca đó (một ca Full time của HRM có thể ứng với hai ca nghỉ trên web)
const oNghiQ = (ngs) => html`<span class="bch-c bch-w"><span class="bch-nh">Web</span>${ngs.map((n) => html`<strong>${n.cs} · ${n.ca}</strong><span>Nghỉ: ${n.lyDo}${n.thay ? ` · thay: ${n.thay}` : ''}</span>`)}
    <strong class="bch-mt">${ngs.some((n) => !n.duyet) ? 'Chưa duyệt' : 'Không phạt'}</strong></span>`;
// ba ô của một KHOẢN CỘNG / TRỪ NHẬP TAY (tệp 299) trong khung người — anh Tiến 09/12: "khoản nhập tay hiện trong khung từng người"
const ktO = (k) => { const c = k.cong ? 'cộng' : 'trừ';
  return html`<span class="bch-c bch-w"><span class="bch-nh">Web</span><strong>${k.cs}</strong><strong class="${k.cong ? 'bch-x2g' : 'bch-mt'}">${k.cong ? 'Cộng' : 'Trừ'} ${vnd(k.tien)}đ</strong><span>${k.ly_do}</span></span>
    <span class="bch-c bch-h"><span class="bch-nh">HRM</span><span>${k.phieu === 'co' ? `Đã có phiếu ${c} ${vnd(k.tien)}đ` : k.phieu === 'chua' ? `Chưa có phiếu ${c} ${vnd(k.tien)}đ` : k.phieu === 'tm' ? 'Trả lương tiền mặt — không lập phiếu trên HRM' : ''}</span></span>
    <span class="bch-c bch-le"><span><span class="pill bch-${k.phieu === 'co' ? 'ok' : k.phieu === 'chua' ? 'canh' : 'info'}">${k.phieu === 'co' ? 'Khoản nhập tay — khớp' : k.phieu === 'chua' ? `Thiếu phiếu ${c}` : 'Khoản nhập tay'}</span></span>
      ${k.phieu === 'chua' ? html`<span class="bch-vi">Có sẵn trong file phiếu ở Bước 2. Lập trên HRM rồi thì tích ô đầu dòng.</span>` : ''}</span>`; };
// Một ca: ô tích · ngày · WEB ghi gì · HRM ghi gì · lệch chỗ nào (kèm việc cần làm)
const dong = (i, can) => (i.kt ? html`<label class="bch-i bch-so bch-ktr" data-k="${i.k}" data-cs="${i.cs}" data-kieu="${i.kieu}" data-xong="${i.xong ? 1 : 0}">
    <input type="checkbox" class="check" data-lc="${i.k}" ${i.xong ? 'checked' : ''} ${can ? '' : 'disabled'} aria-label="Đã làm trên HRM">
    <span class="bch-ng">${dmy(i.d)}</span>${ktO(i.kt)}</label>`
  : i.ng || i.x2 ? html`<label class="bch-i bch-so ${i.ng ? 'bch-ngr' : 'bch-x2r'}" data-k="${i.k}" data-id="${(i.ng || i.x2).id}" data-cs="${i.cs}" data-kieu="${i.kieu}" data-xong="${i.xong ? 1 : 0}">
    <input type="checkbox" class="check" data-lc="${i.k}" ${i.xong ? 'checked' : ''} ${can ? '' : 'disabled'} aria-label="Đã xem">
    <span class="bch-ng">${dmy(i.d)}</span>${i.ng ? nghiO(i.ng, i.nhom) : x2O(i.x2)}</label>`
  : html`<label class="bch-i bch-so" data-k="${i.k}" data-cs="${i.cs}" data-kieu="${i.kieu}" data-xong="${i.xong ? 1 : 0}">
    <input type="checkbox" class="check" data-lc="${i.k}" ${i.xong ? 'checked' : ''} ${can ? '' : 'disabled'} aria-label="Đã xem, để nguyên">
    <span class="bch-ng">${dmy(i.d)}</span>${i.ngs ? oNghiQ(i.ngs) : oWeb(i.web)}${oHrm(i.hrm)}
    <span class="bch-c bch-le"><span><span class="pill bch-${KIEU[i.kieu][1]}">${KIEU[i.kieu][0]}</span></span><span class="bch-vi">${i.text}</span>${i.ghi ? html`<span class="st-meta">${i.ghi}</span>` : ''}</span></label>`);

// đếm ở đầu khung một người: chỗ lệch (ca / giờ) + dòng nghỉ / x2
export const soCaDemNguoi = (items) => { const a = items.filter((i) => !i.them), b = items.filter((i) => i.them), xa = a.filter((i) => i.xong).length, xb = b.filter((i) => i.xong).length;
  const ten = b.some((i) => i.kieu === 'khoan') ? (b.every((i) => i.kieu === 'khoan') ? 'khoản nhập tay' : 'dòng nghỉ / x2 / khoản') : 'dòng nghỉ / x2';
  return [a.length ? (xa ? `${xa}/${a.length} để nguyên` : `${a.length} chỗ lệch`) : '', b.length ? (xb ? `${xb}/${b.length} ${ten} đã xem` : `${b.length} ${ten}`) : ''].filter(Boolean).join(' · '); };

export function soCaHtml(R, can) {
  const cs = [...new Set(R.lech.flatMap((p) => p.items.map((i) => i.cs)))].filter(Boolean).sort(), kieu = Object.keys(KIEU).filter((k) => R.dem[k]);
  const r = R.rieng, nH = r.ngoaiHrm.reduce((a, x) => a + x.so, 0), nW = r.ngoaiWeb.reduce((a, x) => a + x.so, 0), coRieng = r.tm || r.psNgan || r.box || r.quenNghi || nH || nW;
  return html`<div id="bch-sc-dau" class="stack" style="gap:6px">${soCaDau(R)}</div>
    ${R.tong ? html`<div class="toolbar" style="gap:8px;flex-wrap:wrap">
        <select class="input sm" id="bch-sc-cs" aria-label="Cơ sở" style="flex:0 1 auto"><option value="">Mọi cơ sở</option>${cs.map((c) => html`<option value="${c}">${c}</option>`)}</select>
        <select class="input sm" id="bch-sc-kieu" aria-label="Kiểu lệch" style="flex:0 1 auto;min-width:0"><option value="">Mọi kiểu lệch</option>${kieu.map((k) => html`<option value="${k}">${KIEU[k][0]} (${R.dem[k]})</option>`)}</select>
        <label style="display:flex;gap:6px;align-items:center;white-space:nowrap"><input type="checkbox" class="check" id="bch-sc-chua"> Chỉ hiện chưa xử lý</label></div>
      <div id="bch-sc-ds">${R.lech.map((p) => { const chua = p.items.filter((i) => !i.xong).length;
        return html`<div class="bch-p" data-emp="${p.e}"><div class="bch-ph"><strong>${p.code} – ${p.name}</strong>
          <span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="st-meta" data-dem>${soCaDemNguoi(p.items)}</span>
            ${can && R.coKhoan ? html`<button type="button" class="btn sm secondary" data-kt-nv="${p.e}">+ Khoản</button>` : ''}
            ${can && p.items.length >= 2 ? html`<button type="button" class="btn sm secondary" data-lc-het="${p.e}" ${chua ? '' : 'hidden'}>Để nguyên cả người này</button>` : ''}</span></div>
          ${p.items.map((i) => dong(i, can))}
          ${(p.khong || []).length ? html`<details class="bch-pk"><summary>${p.khong.length} ca nghỉ không trừ, không phạt</summary>${p.khong.map((i) => khongDong(i))}</details>` : ''}</div>`; })}</div>
      <div class="st-meta" id="bch-sc-rong" hidden>Không có dòng nào khớp bộ lọc.</div>` : ''}
    ${(R.nghiKhac || []).length ? html`<details id="bch-ng-khong"><summary style="cursor:pointer;font-weight:700;min-height:44px;line-height:44px">${R.nghiKhac.length} ca nghỉ không trừ, không phạt của những người không có gì lệch</summary>${R.nghiKhac.map((i) => khongDong(i, true))}</details>` : ''}
    ${r.thieuRa.length ? html`<div class="alert warn" id="bch-sc-ra"><strong>Ngoài danh sách trên: ${r.thieuRa.length} ca trên HRM có giờ vào nhưng chưa có giờ ra — HRM đang tính 0 giờ.</strong> Web không có người / ca này nên không tự so được; anh xem và bổ sung giờ ra trên HRM:
      ${r.thieuRa.map((x) => html`<div class="bch-th" data-ra="${x.ma}">${x.ma} – ${x.ten} · ${dmy(x.d)} · ${x.cs} · ${x.tenCa} · vào ${x.vao}</div>`)}</div>` : ''}
    ${(r.quenPhat || []).length ? html`<div class="alert warn" id="bch-sc-qp"><strong>Ngoài danh sách trên: ${r.quenPhat.length} ca HRM xếp lịch mà không chấm công — HRM đang phạt.</strong> Web không có người mang mã này nên không tự so được; anh xem từng ca trên HRM:
      ${r.quenPhat.map((x) => html`<div class="bch-th" data-qp="${x.ma}">${x.ma} – ${x.ten} · ${dmy(x.d)} · ${x.cs} · ${x.tenCa}${x.phat ? ` · phạt ${vnd(x.phat)}đ` : ''}</div>`)}</div>` : ''}
    ${(r.gioNho || []).length ? html`<details id="bch-sc-gio-nho"><summary style="cursor:pointer;font-weight:700;min-height:36px;line-height:36px">${r.gioNho.length} ca lệch giờ không đáng kể — đã gập</summary>
      <div class="st-meta">Hai bên đều có ca. HRM nhiều giờ hơn web (${r.gioNho.filter((x) => !x.it).length} ca), hoặc ít hơn dưới 1 tiếng (${r.gioNho.filter((x) => x.it).length} ca). Không cần xử lý, không khoá file phiếu.</div>
      ${r.gioNho.map((x) => html`<div class="bch-th" data-gn="${x.code}">${x.code} – ${x.name} · ${dmy(x.d).slice(0, 5)} · ${x.cs} · ${x.ca} · web ${x.in}–${x.out} · HRM ${x.vao}–${x.ra} · HRM ${x.noi}</div>`)}</details>` : ''}
    ${coRieng ? html`<details id="bch-sc-rieng"><summary style="cursor:pointer;font-weight:700;min-height:36px;line-height:36px">Không tính là lệch — anh xem qua</summary>
      ${nH ? html`<div class="bch-th" data-r="ngoai-hrm"><strong>${r.ngoaiHrm.length} người có ca trên web nhưng không có trong file HRM (${nH} ca)</strong> — HRM không trả lương những ca này: ${r.ngoaiHrm.map((x) => `${x.code} – ${x.name} (${x.so} ca)`).join(' · ')}</div>` : ''}
      ${r.tm ? html`<div class="bch-th" data-r="tm">${r.tm} ca thuộc diện trả tiền mặt — HRM không có công là đúng.</div>` : ''}
      ${nW ? html`<div class="bch-th" data-r="ngoai-web">${r.ngoaiWeb.length} mã chỉ có trên HRM, web không có người này trong Bảng công (${nW} ca): ${r.ngoaiWeb.map((x) => `${x.ma} – ${x.ten} (${x.so} ca)`).join(' · ')}</div>` : ''}
      ${r.quenNghi ? html`<div class="bch-th" data-r="quen">${r.quenNghi} ca HRM có xếp nhưng không chấm công, web cũng không ghi đi làm — HRM không phạt những ca này.</div>` : ''}
      ${r.box ? html`<div class="bch-th" data-r="box">${r.box} ca ở Box trên HRM — web không chấm Box.</div>` : ''}
      ${r.psNgan ? html`<div class="bch-th" data-r="ps">${r.psNgan} ca phát sinh không quá 1 tiếng trên HRM (bấm vào sớm trước giờ ca) — không đem so.</div>` : ''}</details>` : ''}`;
}
