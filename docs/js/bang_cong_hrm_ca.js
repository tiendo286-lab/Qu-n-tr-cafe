// Đối soát lương HRM › bước ③ "So ca web ↔ HRM" (anh Tiến chốt 09/12/2026, thiết kế lại 10/12): phần HIỂN THỊ.
// Mỗi dòng là một ca đặt HAI BÊN cạnh nhau (Web ghi gì · HRM ghi gì · lệch chỗ nào + "→ việc cần làm"); phiếu cần lập nằm ngay trên dòng;
// ô tích theo luật mới (bang_cong_hrm_viec_tinh.js): tự tích · vàng "chờ file" · xanh; người xong xanh và thu gọn.
// Phép so ở bang_cong_hrm_ca_tinh.js; nối file, tích, khoá file phiếu ở bang_cong_hrm.js.
import { dmy } from './tien.js?v=2026.12.10.33';
import { html } from './ui.js?v=2026.12.10.33';
import { NHOM, VIEC } from './bang_cong_hrm_viec_tinh.js?v=2026.12.10.33';

export const LOAI = { x2: ['Cộng x2', 'ok'], tru: ['Trừ', 'tru'], phat: ['Phạt', 'tru'], am: ['Trừ âm tiền', 'tru'], tc: ['Phụ cấp thông ca', 'info'], tay_c: ['Phiếu cộng thêm', 'ok'], tay_t: ['Phiếu trừ thêm', 'tru'] };
export const KIEU = { thieu_hrm: ['Thêm công', 'tru'], quen_cc: ['Quên chấm công', 'tru'], doi_quan: ['Đổi quán', 'tru'], thieu_ra: ['Thiếu giờ ra', 'tru'], khac_cs: ['Khác chi nhánh', 'info'], khac_ca: ['Khác ca', 'info'],
  thua_hrm: ['HRM có, web không', 'canh'], tm_trung: ['Tiền mặt + HRM', 'canh'], gio_it: ['HRM ít giờ hơn', 'canh'], gio_nhieu: ['HRM nhiều giờ hơn', 'info'],
  quen_phat: ['HRM đang phạt', 'tru'], khoan: ['Khoản nhập tay', 'info'],
  nghi: ['Nghỉ có trừ / phạt', 'tru'], nghi_cd: ['Nghỉ chưa duyệt', 'canh'], nghi_cong: ['Nghỉ mà HRM có công', 'tru'], x2: ['Được x2', 'ok'] };
const DEM = { thieu_hrm: 'web có, HRM chưa có', quen_cc: 'HRM có ca, quên chấm công', doi_quan: 'lịch quán này, làm quán khác', thieu_ra: 'HRM thiếu giờ ra', khac_cs: 'khác chi nhánh', khac_ca: 'khác ca', thua_hrm: 'HRM có, web không ghi', tm_trung: 'ca tiền mặt mà HRM cũng có', gio_it: 'HRM ít giờ hơn web', gio_nhieu: 'HRM nhiều giờ hơn web', quen_phat: 'HRM xếp ca không chấm công, web không đi làm' };

// Bước ①: ô chọn file Báo cáo lương (bắt buộc) + Bảng chấm công (không bắt buộc — anh Tiến chọn 09/12); file lưu trên web (tệp 298)
export const taiKhung = (ml) => html`<label class="bch-xb"><strong>File "Báo cáo lương" tháng ${ml} xuất từ HRM</strong>
      <span class="st-meta">Web đọc phiếu HRM (bước ②), đặt từng ca trên web cạnh ca trên HRM (bước ③) và tính tiền phiếu (bước ⑤). Chọn xong web lưu lại: máy nào mở cũng thấy, không phải chọn lại. Sửa trên HRM xong thì chọn file mới — web bỏ file cũ, dùng file mới.</span>
      <input type="file" id="bch-fl" accept=".xlsx,.xls"></label>
    <label class="bch-xb"><strong>File "Bảng chấm công" tháng ${ml} xuất từ HRM <span class="st-meta">(không bắt buộc)</span></strong>
      <span class="st-meta">Chọn thêm để web chỉ rõ: ca nào HRM đã xếp nhưng quên chấm công (chỉ cần bổ sung chấm công), ca nào HRM chưa xếp (phải thêm ca). Có nhiều file thì chọn tất cả một lúc.</span>
      <input type="file" id="bch-fc" accept=".xlsx,.xls" multiple></label>
    <div id="bch-cc-kq"></div>
    <div id="bch-nho"></div>`;
// Bước ③: kết quả so ca + khung "Tải lại file HRM" ở cuối
export const soCaKhung = () => html`<div id="bch-sc" class="stack" style="gap:8px"><div id="bch-sc-kq" class="stack" style="gap:8px"></div>
    <div id="bch-tl" class="bch-tl stack" style="gap:6px"><strong>Tải lại file HRM — kiểm tra ca / giờ đã sửa</strong>
      <span class="st-meta">Anh sửa ca / giờ / chi nhánh trên HRM xong → xuất lại Báo cáo lương → chọn ở đây. Web thay file cũ, tính lại cả bước này: dòng đã khớp tự xanh, chỉ còn báo chỗ còn thiếu.</span>
      <input type="file" id="bch-fl2" accept=".xlsx,.xls" aria-label="Tải lại file Báo cáo lương"><div id="bch-tl-kq"></div></div></div>`;

// ---- Nghỉ (trừ lương / phạt) và x2 (bang_cong_hrm_nghi_tinh.js): nằm NGAY TRONG khung từng nhân viên — anh Tiến 09/12:
// "thêm vào cùng phần bên trên, kiểm tra từng nhân viên 1 là xong, k tách riêng ra". Có ô tích "đã xem" như dòng lệch; không khoá file phiếu.
const vnd = (n) => (Number(n) || 0).toLocaleString('vi-VN');
const gioChu = (n) => (Number(n) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const CONG = { co: (h) => `Vẫn có công: ${h.ten}, vào ${h.vao || '?'} – ra ${h.ra}`, thieu_ra: (h) => `Có giờ vào ${h.vao}, thiếu giờ ra`, quen: () => 'Có lịch, không chấm công', khong: () => 'Không có công ca này', khong_ro: () => '' };
const phieuChu = (m) => (m.phieu === 'hrm_tu' ? `HRM đã tự phạt quên chấm công${m.hrmTien ? ` ${vnd(m.hrmTien)}đ` : ''}${m.hrmTien && m.tien != null && m.hrmTien !== m.tien ? ` — khác mức web (${vnd(m.tien)}đ)` : ''}` : m.phieu === 'co' ? `Đã có phiếu trừ ${vnd(m.tien)}đ` : m.phieu === 'chua' ? `Chưa có phiếu trừ ${vnd(m.tien)}đ` : m.phieu === 'khac' ? `Có phiếu trừ cùng ngày ${vnd(m.khacTien)}đ — khác số tiền (web ${vnd(m.tien)}đ)`
  : m.phieu === 'tm' ? 'Trả lương tiền mặt — không lập phiếu trên HRM' : m.tien == null ? 'Chưa tính được tiền trừ (không có lương giờ người thay trong file HRM)' : '');
const CONG_X2 = { co: (h) => `Có công: ${h.ten}, vào ${h.vao || '?'} – ra ${h.ra}`, thieu_ra: (h) => `Có giờ vào ${h.vao}, thiếu giờ ra — HRM tính 0 giờ`, quen: () => 'Có lịch, chưa chấm công', khong: () => 'Không có công ca này', khong_ro: () => '' };
const x2Phieu = (i) => (i.phieu === 'co' ? `Đã có phiếu cộng ${vnd(i.tien)}đ` : i.phieu === 'chua' ? `Chưa có phiếu cộng ${vnd(i.tien)}đ` : i.phieu === 'khac' ? `Có phiếu cộng cùng ngày ${vnd(i.khacTien)}đ — khác số tiền (web ${vnd(i.tien)}đ)`
  : i.phieu === 'tm' ? 'Trả tiền mặt — không lập phiếu trên HRM' : i.tien == null ? 'Chưa tính được tiền x2 (không có lương giờ trong file HRM)' : '');
// ba ô Web | HRM | lệch của một ca NGHỈ (i = dòng của soNghiHrm; nhom = tru | chua | khong; ten = ghi thêm mã – tên khi đứng ngoài khung người)
const nghiO = (i, nhom, ten = false, viec = '', duoi = '') => html`<span class="bch-c bch-w"><span class="bch-nh">Web</span><strong>${ten ? `${i.code} – ${i.name} · ` : ''}${i.cs} · ${i.ca}</strong><span>Nghỉ: ${i.lyDo}${i.thay ? ` · thay: ${i.thay}` : ''}</span>
      ${i.x2 ? html`<span class="bch-x2g">Người thay được x2 ${gioChu(i.x2.gio)} giờ — ${i.x2.chiu === 'nguoi_nghi' ? 'trừ vào người nghỉ' : 'quán chịu'}</span>` : ''}
      ${i.muc.map((m) => html`<strong class="bch-mt">${m.loai === 'phat' ? 'Phạt' : 'Trừ'} ${m.tien == null ? '' : `${vnd(m.tien)}đ`}${m.vi ? ` (${m.vi})` : ''}</strong>`)}${i.gioTru ? html`<span class="st-meta">web trừ ${i.gioTru} giờ công</span>` : ''}</span>
    <span class="bch-c bch-h"><span class="bch-nh">HRM</span>${CONG[i.hrm.cong](i.hrm) ? html`<span>${CONG[i.hrm.cong](i.hrm)}</span>` : ''}
      ${i.muc.map((m) => (phieuChu(m) ? html`<span>${phieuChu(m)}</span>` : ''))}${(i.phieuKhac || []).length ? html`<span class="st-meta">Phiếu trừ khác của người này trong tháng: ${i.phieuKhac.map((p) => `${dmy(p.ngay).slice(0, 5)} ${vnd(p.tien)}đ`).join(' · ')}</span>` : ''}</span>
    <span class="bch-c bch-le">${viec}${nhom === 'chua' ? html`<span><span class="pill bch-canh">Nghỉ chưa duyệt</span></span><span class="bch-vi">Duyệt ở Duyệt theo buổi rồi mới biết có trừ / phạt không.</span>` : ''}
      ${i.lech.includes('co_cong') ? html`<span><span class="pill bch-tru">HRM vẫn có công</span></span><span class="bch-vi">Web ghi nghỉ ca này — xem lại bên nào đúng.</span>` : ''}
      ${i.lech.includes('thieu_phieu') ? html`<span><span class="pill bch-canh">Thiếu phiếu trừ</span></span>` : ''}
      ${i.lech.includes('khac_phat') ? html`<span><span class="pill bch-canh">Khác mức phạt</span></span><span class="bch-vi">HRM tự phạt khác số tiền web ghi — xem lại bên nào đúng.</span>` : ''}
      ${nhom !== 'chua' && !i.lech.length ? html`<span><span class="pill bch-ok">${i.muc.length ? 'Nghỉ có trừ / phạt — khớp' : 'Nghỉ không trừ'}</span></span>` : ''}${duoi}</span>`;
// ba ô của một ca ĐƯỢC X2 (đứng trong khung của người LÀM)
const x2O = (i, viec = '', duoi = '') => html`<span class="bch-c bch-w"><span class="bch-nh">Web</span><strong>${i.cs} · ${i.ca}</strong><span>${i.thayCho ? `Làm thay ${i.thayCho}` : 'Làm thêm'}${i.lyDo ? ` (${i.lyDo})` : ''}</span>
      <strong class="bch-x2g">x2 ${gioChu(i.gio)} giờ${i.tien != null ? ` = ${vnd(i.tien)}đ` : ''} — ${i.chiu === 'nguoi_nghi' ? 'trừ vào người nghỉ' : 'quán chịu'}</strong></span>
    <span class="bch-c bch-h"><span class="bch-nh">HRM</span>${CONG_X2[i.hrm.cong](i.hrm) ? html`<span>${CONG_X2[i.hrm.cong](i.hrm)}</span>` : ''}${x2Phieu(i) ? html`<span>${x2Phieu(i)}</span>` : ''}</span>
    <span class="bch-c bch-le">${viec}${!i.duyet ? html`<span><span class="pill bch-canh">x2 chưa duyệt</span></span>` : ''}
      ${i.lech.includes('thieu_cong') ? html`<span><span class="pill bch-tru">HRM chưa có công</span></span><span class="bch-vi">Được x2 nhưng HRM chưa có công ca này — chưa có lương ca, x2 cũng chưa có nền để cộng.</span>` : ''}
      ${i.lech.includes('thieu_phieu') ? html`<span><span class="pill bch-canh">Thiếu phiếu cộng</span></span>` : ''}
      ${i.duyet && !i.lech.length ? html`<span><span class="pill bch-ok">Được x2 — khớp</span></span>` : ''}${duoi}</span>`;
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
    ? html`<div class="alert warn" id="bch-sc-con"><strong>Còn ${R.conLech} chỗ lệch ca chưa xử lý.</strong> Anh sửa trên HRM rồi tích ô đầu dòng (dòng thành vàng "chờ file"), xong thì tải lại file HRM ở cuối bước này — dòng đã khớp tự xanh. Dòng "HRM không có ca" không tích tay: file mới có ca thì web tự tích. Hết lệch mới tải được file phiếu ở bước ⑤.</div>`
    : html`<div class="alert ok" id="bch-sc-het"><strong>${R.conVang ? `Đã xử lý hết chỗ lệch ca — còn ${R.conVang} dòng đã sửa trên HRM, chờ tải lại file HRM để kiểm tra.` : 'Ca trên HRM và trên web đã khớp.'}</strong>${R.tongCa && !R.conVang ? ` (${R.tongCa} chỗ lệch đã xử lý.)` : ''} Anh làm tiếp bước ⑤ được rồi.</div>`}
  ${R.conPhieu ? html`<div class="st-meta" id="bch-sc-ph"><strong>Còn ${R.conPhieu} dòng phiếu chưa tích.</strong> Tích = đồng ý lập phiếu, phiếu vào file nhập HRM ở bước ⑤; chưa tích thì chưa vào file.</div>` : ''}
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
// ---- phiếu nằm ngay trên dòng cần phiếu (anh Tiến 10/12): khung nét đứt đỏ = trừ, xanh = cộng; tích = đồng ý lập phiếu → vào file nhập HRM
const ttPh = (o) => (o.s?.trang === 'co' ? '✓ HRM đã có phiếu — khớp' : o.s?.trang === 'thieu' ? `Chưa làm file được (${o.s.vi}) — anh tự lập trên HRM` : o.ok ? 'Đã vào file nhập HRM · chờ tải file HRM' : 'Tích = lập phiếu (vào file nhập HRM)');
const phieuO = (o) => { const i = o.i, s = o.s || {};
  return html`<span class="bch-pb ${s.laCong ? 'bch-pb-c' : 'bch-pb-t'}" data-pk="${i.k}" data-ok="${o.ok ? 1 : 0}" data-trang="${s.trang || ''}"><strong>${s.laCong ? 'Phiếu cộng' : 'Phiếu trừ'} ${s.tien != null ? `${vnd(s.tien)}đ` : ''}</strong> · ${i.branch} · ${dmy(i.date).slice(0, 5)}${s.gc ? ` · “${s.gc}”` : ''}
    <span class="bch-pt">${ttPh(o)}</span>${i.xong ? html`<span class="st-meta">Trước đây đã tích "đã làm trên HRM" (cách cũ) — không còn tác dụng; muốn lập phiếu thì tích lại.</span>` : ''}</span>`; };
const nhanTt = (tt, tich) => (tt === 'vang' ? html`<span><span class="pill bch-canh">Đã làm · chờ file HRM</span></span>` : tt === 'xanh' && tich === 'tay' ? html`<span><span class="pill bch-ok">Xong</span></span>` : '');
const viecO = (v) => (v ? html`<span class="bch-vc">→ ${VIEC[v]}</span>${v === 'theo' ? html`<span class="st-meta">HRM có chấm công nên lấy theo HRM — bên HRM không cần sửa. Tích là xong; muốn web khớp luôn thì bấm "Sửa web theo HRM".</span>` : ''}${v === 'bu' ? html`<span class="st-meta">Bấm "Bù vào web" để ghi người này đi làm ca này trên web (làm thêm, không x2, giờ theo HRM); HRM ghi sai thì sửa trên HRM; cố ý giữ thì tích để nguyên.</span>` : ''}` : '');
// ô tích đầu dòng: tự tích (mờ) · chỉ xem · tích dấu dòng (data-lc) · tích đồng ý phiếu (data-dy, có thể nhiều khoá)
const oTich = (i, can) => (i.tich === 'khong' ? html`<input type="checkbox" class="check" disabled aria-label="Tự tích khi file HRM có ca">`
  : i.tich === 'xem' ? html`<input type="checkbox" class="check" checked disabled aria-label="Chỉ xem">`
  : i.ph?.length ? html`<input type="checkbox" class="check" data-dy="${i.dy.join(' ')}" ${i.tt !== 'mo' ? 'checked' : ''} ${can && i.dy.length ? '' : 'disabled'} aria-label="Đồng ý lập phiếu">`
  : html`<input type="checkbox" class="check" data-lc="${i.k}" ${i.tt !== 'mo' ? 'checked' : ''} ${can ? '' : 'disabled'} aria-label="${i.theoHrm ? 'Lấy theo HRM' : ['vang'].includes(i.tt) || ['thieu_ra', 'quen_cc', 'doi_quan', 'quen_phat', 'khac_cs', 'khac_ca'].includes(i.kieu) ? 'Đã sửa trên HRM' : 'Đã xem, để nguyên'}">`);
// Một ca: ô tích · ngày · WEB ghi gì · HRM ghi gì · lệch chỗ nào (đầu cột: "→ việc cần làm"; cuối cột: phiếu)
// tệp 303: dòng HRM có web không → nút Bù vào web (Chủ / Quản lý tổng, khi HRM có đủ giờ vào – ra và ca của HRM ứng với ca web)
const nutBu = (i, buCan) => (i.kieu !== 'thua_hrm' || !buCan || i.tt !== 'mo' ? '' : i.ca && i.hrm?.vao && i.hrm?.ra ? html`<span class="bch-kbtn"><button type="button" class="btn sm" data-bu="${i.k}">Bù vào web</button></span>`
  : html`<span class="st-meta">Chưa bù được: ${!i.ca ? 'ca trên HRM không ứng với ca nào của web' : 'HRM thiếu giờ vào / ra'} — sửa trên HRM hoặc thêm ở Duyệt theo buổi.</span>`);
// 10/12: ca có chấm công HRM → nút mở khung Sửa của Duyệt theo buổi (bước ④), điền sẵn giờ / quán theo HRM; anh xem rồi bấm Lưu
const nutSuaW = (i, buCan) => (i.theoHrm && i.mot && i.web?.r && buCan ? html`<span class="bch-kbtn"><button type="button" class="btn sm secondary" data-suaw="${i.k}">Sửa web theo HRM</button></span>` : '');
// 10/12: HRM đã tự phạt quên chấm công mà web cũng phạt bỏ ca → báo ĐỎ, chọn giữ một bên
const p2O = (p, can) => (!p ? '' : html`<span class="bch-p2${p.chon ? ' xong' : ''}" data-p2k="${p.id}"><strong>Phạt hai lần: HRM tự phạt quên chấm công${p.hrm != null ? ` ${vnd(p.hrm)}đ` : ''}, web cũng phạt bỏ ca${p.web != null ? ` ${vnd(p.web)}đ` : ''} — chỉ giữ một khoản.</strong>
    <span>${p.chon === 'hrm' ? 'Đã chọn giữ phạt của HRM: phiếu phạt của web không vào file.' : p.chon === 'web' ? 'Đã chọn giữ phạt của web: anh xoá khoản phạt tự động trên HRM; phiếu phạt của web vào file khi tích đồng ý lập phiếu.' : 'Chọn giữ phạt bên nào:'}</span>
    ${can ? html`<span class="bch-kbtn"><button type="button" class="btn sm${p.chon === 'hrm' ? '' : ' secondary'}" data-p2="hrm:${p.id}" aria-pressed="${p.chon === 'hrm'}">Giữ phạt của HRM</button><button type="button" class="btn sm${p.chon === 'web' ? '' : ' secondary'}" data-p2="web:${p.id}" aria-pressed="${p.chon === 'web'}">Giữ phạt của web</button></span>` : ''}</span>`);
const dong = (i, can, buCan = false) => { const duoi = html`${p2O(i.p2, can)}${nhanTt(i.tt, i.tich)}${i.tich === 'khong' ? html`<span class="st-meta">Tự tích khi file HRM mới có ca này.</span>` : ''}${nutBu(i, buCan)}${nutSuaW(i, buCan)}${(i.ph || []).map(phieuO)}`;
  return i.ng || i.x2 ? html`<label class="bch-i bch-so ${i.ng ? 'bch-ngr' : 'bch-x2r'}" data-k="${i.k}" data-cs="${i.cs}" data-kieu="${i.kieu}" data-viec="${i.viec || ''}" data-tt="${i.tt}" data-id="${(i.ng || i.x2).id}">${oTich(i, can)}
    <span class="bch-ng">${dmy(i.d)}</span>${i.ng ? nghiO(i.ng, i.nhom, false, viecO(i.viec), duoi) : x2O(i.x2, viecO(i.viec), duoi)}</label>`
  : html`<label class="bch-i bch-so" data-k="${i.k}" data-cs="${i.cs}" data-kieu="${i.kieu}" data-viec="${i.viec || ''}" data-tt="${i.tt}">${oTich(i, can)}
    <span class="bch-ng">${dmy(i.d)}</span>${i.ngs ? oNghiQ(i.ngs) : oWeb(i.web)}${oHrm(i.hrm)}
    <span class="bch-c bch-le">${viecO(i.viec)}<span><span class="pill bch-${KIEU[i.kieu][1]}">${KIEU[i.kieu][0]}</span></span><span class="bch-vi">${i.text}</span>${i.ghi ? html`<span class="st-meta">${i.ghi}</span>` : ''}${duoi}</span></label>`; };
// phiếu không gắn dòng nào (trừ âm tiền, phiếu thêm tay, phiếu khác): một dòng riêng; phiếu thêm tay có Sửa / Xoá
const dongPhieu = (o, can, coKhoan) => { const i = o.i, tay = i.loai === 'tay_c' || i.loai === 'tay_t', id = tay ? i.k.slice(3) : '';
  return html`<label class="bch-i bch-so bch-pl" data-k="${i.k}" data-cs="${i.branch}" data-kieu="phieu" data-viec="${o.viec}" data-tt="${o.tt}">
    <input type="checkbox" class="check" data-dy="${o.dy.join(' ')}" ${o.tt === 'xanh' || o.ok ? 'checked' : ''} ${can && o.tt !== 'xanh' ? '' : 'disabled'} aria-label="Đồng ý lập phiếu">
    <span class="bch-ng">${dmy(i.date)}</span>
    <span class="bch-c bch-pw">${viecO(o.viec)}<span><span class="pill bch-${LOAI[i.loai][1]}">${LOAI[i.loai][0]}</span> <strong>${i.text}</strong></span>${i.sub ? html`<span class="st-meta">${i.sub}</span>` : ''}${nhanTt(o.tt, 'tay')}${phieuO(o)}
      ${tay && can && coKhoan ? html`<span class="bch-kbtn"><button type="button" class="btn sm secondary" data-kt-sua="${id}">Sửa</button><button type="button" class="btn sm secondary" data-kt-xoa="${id}">Xoá</button></span>` : ''}</span></label>`; };
// tiền ăn thông ca khác chi nhánh: nhiều → gập một dòng trong khung người, có "Tích cả n phiếu"
const tcHtml = (p, can) => { if (!p.tc.length) return ''; const tong = p.tc.reduce((a, o) => a + (Number(o.s?.tien) || 0), 0), da = p.tc.filter((o) => o.ok || o.tt === 'xanh').length, mo = p.tc.filter((o) => o.tt !== 'xanh');
  return html`<details class="bch-tc" data-tc="${p.e}"><summary>Phiếu tiền ăn thông ca khác chi nhánh — ${p.tc.length} phiếu, ${vnd(tong)}đ <span class="st-meta">(đã ẩn vì nhiều) · đã tích ${da}/${p.tc.length}</span></summary>
    ${can && mo.length ? html`<label class="bch-tca"><input type="checkbox" class="check" data-dy="${mo.flatMap((o) => o.dy).join(' ')}" data-tca="1" ${mo.every((o) => o.ok) ? 'checked' : ''}> Tích cả ${mo.length} phiếu (lập hết)</label>` : ''}
    ${p.tc.map((o) => dongPhieu(o, can, false))}</details>`; };
// dòng đã khớp (đã sửa trên HRM, file mới không còn lệch) — xanh, chỉ để xem
const dongCu = (g, buCan = false) => html`<div class="bch-i bch-so bch-cu${g.bu ? ' bch-dabu' : ''}" data-k="${g.k}" data-cs="${g.cs}" data-kieu="cu" data-viec="" data-tt="xanh"><span class="bch-okd" aria-hidden="true">✓</span><span class="bch-ng">${dmy(g.d)}</span>
  <span class="bch-c" style="grid-column:3/-1">${g.cs ? `${g.cs}${g.ca ? ` · ca ${g.ca}` : ''} — ` : ''}${g.bu ? html`<strong>Đã bù vào web</strong> — làm thêm, giờ theo HRM ${g.bu.in}–${g.bu.out} · ${g.bu.boi || ''} bấm lúc ${String(g.bu.luc || '').slice(11, 16)} ${dmy(String(g.bu.luc || '').slice(0, 10)).slice(0, 5)}${g.bu.con ? '' : ' · người này đã bị bỏ khỏi ca bằng đường khác'}${buCan ? html` <button type="button" class="btn sm secondary" data-bobu="${g.bu.k}">Bỏ bù</button>` : ''}` : `${NHOM[g.nhom] || 'Chỗ lệch'} — đã khớp trên file HRM mới`}</span></div>`;
// 10/12 anh Tiến "muốn hiện rõ thông tin để đối soát không bị nhầm": ca trả tiền mặt không đem so với HRM, nhưng phải thấy rõ từng ca và làm hộ ai.
// data-nv có cả tên người được làm hộ: lọc tên người nghỉ cũng thấy ca người khác làm hộ người đó
const tmKhung = (ds) => { if (!ds.length) return '';
  const by = new Map(); for (const x of ds) { if (!by.has(x.e)) by.set(x.e, { e: x.e, code: x.code, name: x.name, ca: [] }); by.get(x.e).ca.push(x); }
  const ng = [...by.values()].sort((a, b) => String(a.code).localeCompare(String(b.code), 'vi', { numeric: true }));
  return html`<section id="bch-sc-tm" class="stack" style="gap:6px"><h4 style="margin:0">Ca trả lương tiền mặt — không so với HRM (${ng.length} người · ${ds.length} ca)</h4>
    <div class="st-meta">Những ca này web trả tiền mặt (người đã ngừng làm, người ngoài, người nhận tiền mặt) nên HRM không có công là đúng, không nằm trong danh sách lệch phía trên. Ghi rõ từng ca, làm hộ ai, để đối soát không nhầm. Chỉ để xem.</div>
    ${ng.map((p) => { const ho = [...new Set(p.ca.flatMap((x) => String(x.ho?.ten || '').split(', ')).filter(Boolean))];
      return html`<details class="bch-p bch-ptm" data-tm-emp="${p.e}" data-nv="${[`${p.code} – ${p.name}`, ...new Set(p.ca.map((x) => x.ho?.nv).filter(Boolean))].join(' · ').toLowerCase()}" open><summary class="bch-ph"><strong>${p.code} – ${p.name}</strong>
        <span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="pill bch-info">Trả tiền mặt</span><span class="st-meta">${p.ca.length} ca${ho.length ? ` · làm hộ ${ho.join(', ')}` : ''}</span><span class="bch-gon" aria-hidden="true"></span></span></summary>
        ${p.ca.map((x) => html`<div class="bch-th bch-tmca" data-tmca="${x.r}:${x.e}" data-cs="${x.cs}"><strong>${dmy(x.d).slice(0, 5)}</strong> · ${x.cs} · ca ${x.ca}${x.in ? ` · ${x.in}–${x.out || '?'}` : ''}${x.ho ? html` · <strong>${x.ho.ten ? `làm hộ ${x.ho.ten}` : 'làm thêm'}</strong>${x.ho.ly ? ` (${x.ho.ly})` : ''}` : ' · ca của mình'}</div>`)}</details>`; })}</section>`; };
const demNguoi = (p) => `${p.nx}/${p.n} xong${p.tt === 'vang' ? ' · đã làm, chờ tải file HRM' : ''}`;

export function soCaHtml(R, can) {
  const cs = [...new Set(R.lech.flatMap((p) => p.items.map((i) => i.cs).concat(p.phLe.map((o) => o.i.branch))))].filter(Boolean).sort(), kieu = Object.keys(KIEU).filter((k) => R.dem[k]);
  const r = R.rieng, nH = r.ngoaiHrm.reduce((a, x) => a + x.so, 0), nW = r.ngoaiWeb.reduce((a, x) => a + x.so, 0), coRieng = r.tm || r.psNgan || r.box || r.quenNghi || nH || nW, dv = R.dem.viec || {};
  return html`<div id="bch-sc-dau" class="stack" style="gap:6px">${soCaDau(R)}</div>
    <div class="st-meta bch-chuthich"><strong>Ô tích đầu dòng:</strong> HRM không có ca — không tích tay, file HRM mới có ca thì web tự tích · Thiếu giờ ra, quên chấm công, HRM đang phạt, khác chi nhánh / ca — tích = đã sửa trên HRM (vàng "chờ file"), tải lại file khớp thì xanh · Dòng có phiếu — tích = đồng ý lập phiếu, vào file nhập HRM ở bước ⑤ · Lệch giờ, tiền mặt + HRM — tích = để nguyên · HRM có web không — bấm Bù vào web (hoặc tích để nguyên).</div>
    ${R.lech.length ? html`<div class="toolbar" style="gap:8px;flex-wrap:wrap">
        <select class="input sm" id="bch-sc-viec" aria-label="Việc cần làm" style="flex:0 1 auto;min-width:0"><option value="">Mọi việc cần làm</option>${Object.keys(VIEC).map((v) => html`<option value="${v}">${VIEC[v]} (${dv[v] || 0})</option>`)}</select>
        <select class="input sm" id="bch-sc-cs" aria-label="Cơ sở" style="flex:0 1 auto"><option value="">Mọi cơ sở</option>${cs.map((c) => html`<option value="${c}">${c}</option>`)}</select>
        <select class="input sm" id="bch-sc-kieu" aria-label="Kiểu lệch" style="flex:0 1 auto;min-width:0"><option value="">Mọi kiểu lệch</option>${kieu.map((k) => html`<option value="${k}">${KIEU[k][0]} (${R.dem[k]})</option>`)}</select>
        <label style="display:flex;gap:6px;align-items:center;white-space:nowrap"><input type="checkbox" class="check" id="bch-sc-chua"> Chỉ hiện chưa xử lý</label>
        <span style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn sm secondary" id="bch-gon-het">Thu gọn tất cả</button><button type="button" class="btn sm secondary" id="bch-mo-het">Mở tất cả</button></span></div>
      <div id="bch-sc-ds">${R.lech.map((p) => { const nut = p.items.filter((i) => i.tich === 'tay' && !i.ph.length);
        const dau = html`<strong>${p.tt === 'xong' ? '✓ ' : ''}${p.code} – ${p.name}</strong>
          <span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="st-meta" data-dem>${demNguoi(p)}</span>
            ${can && R.coKhoan && p.tt !== 'xong' ? html`<button type="button" class="btn sm secondary" data-kt-nv="${p.e}" data-kt-cong="1">+ Phiếu cộng</button><button type="button" class="btn sm secondary" data-kt-nv="${p.e}" data-kt-cong="0">+ Phiếu trừ</button>` : ''}
            ${can && nut.length >= 2 && p.tt !== 'xong' ? html`<button type="button" class="btn sm secondary" data-lc-het="${p.e}" ${nut.some((i) => i.tt === 'mo') ? '' : 'hidden'}>Để nguyên cả người này</button>` : ''}<span class="bch-gon" aria-hidden="true"></span></span>`;
        const than = html`${p.items.map((i) => dong(i, can, R.buCan))}${p.phLe.map((o) => dongPhieu(o, can, R.coKhoan))}${tcHtml(p, can)}${p.cu.map((g) => dongCu(g, R.buCan))}
          ${(p.khong || []).length ? html`<details class="bch-pk"><summary>${p.khong.length} ca nghỉ không trừ, không phạt</summary>${p.khong.map((i) => khongDong(i))}</details>` : ''}`;
        // 10/12 anh Tiến "cho t nút thu gọn nhân viên": mọi khung người là <details> — người xong mặc định gập, người còn việc mặc định mở; bấm đầu khung để thu gọn / mở
        return html`<details class="bch-p${p.tt === 'xong' ? ' bch-pxong' : ''}" data-emp="${p.e}" data-tt="${p.tt}" data-nv="${`${p.code} – ${p.name}`.toLowerCase()}" ${p.tt === 'xong' ? '' : 'open'}><summary class="bch-ph">${dau}</summary>${than}</details>`; })}</div>
      <div class="st-meta" id="bch-sc-rong" hidden>Không có dòng nào khớp bộ lọc.</div>` : ''}
    ${tmKhung(r.tmCa || [])}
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
