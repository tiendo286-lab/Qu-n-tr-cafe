// Bảng công › thẻ "Việc cần làm trên HRM" › Bước 1 "So ca với HRM" (anh Tiến chốt 09/12/2026): phần HIỂN THỊ.
// 09/12 anh đổi: mỗi dòng là một ca đặt HAI BÊN cạnh nhau (Web ghi gì · HRM ghi gì · lệch chỗ nào) để anh kiểm tra trước; lệch giờ từ 30 phút cũng hiện (không khoá).
// Phép so ở bang_cong_hrm_ca_tinh.js; nối file, tích "Đã xem, để nguyên" và khoá file phiếu ở bang_cong_hrm.js.
import { dmy } from './tien.js?v=2026.12.09.9';
import { html } from './ui.js?v=2026.12.09.9';

export const KIEU = { thieu_hrm: ['Thêm công', 'tru'], quen_cc: ['Quên chấm công', 'tru'], thieu_ra: ['Thiếu giờ ra', 'tru'], khac_cs: ['Khác chi nhánh', 'info'], khac_ca: ['Khác ca', 'info'],
  thua_hrm: ['HRM có, web không', 'canh'], tm_trung: ['Tiền mặt + HRM', 'canh'], gio_it: ['HRM ít giờ hơn', 'canh'], gio_nhieu: ['HRM nhiều giờ hơn', 'info'] };
const DEM = { thieu_hrm: 'web có, HRM chưa có', quen_cc: 'HRM có ca, quên chấm công', thieu_ra: 'HRM thiếu giờ ra', khac_cs: 'khác chi nhánh', khac_ca: 'khác ca', thua_hrm: 'HRM có, web không ghi', tm_trung: 'ca tiền mặt mà HRM cũng có', gio_it: 'HRM ít giờ hơn web', gio_nhieu: 'HRM nhiều giờ hơn web' };

// Khung cố định: ô chọn file Báo cáo lương (dùng chung cho Bước 1 và Bước 2) + ô chọn file Bảng chấm công (không bắt buộc — anh Tiến chọn 09/12)
export const soCaKhung = (ml) => html`<div id="bch-sc" class="stack" style="gap:8px">
    <h3 style="margin:0">Bước 1 — Đối soát chấm công web ↔ HRM</h3>
    <label class="bch-xb"><strong>File "Báo cáo lương" tháng ${ml} xuất từ HRM</strong>
      <span class="st-meta">Web đặt từng ca trên web cạnh ca trên HRM và chỉ hiện chỗ lệch: thiếu ca, thiếu giờ ra, khác chi nhánh / ca, giờ chênh từ 30 phút. File này cũng dùng để tính tiền phiếu ở Bước 2. Chọn xong web lưu lại: máy nào mở cũng thấy bảng đối soát, không phải chọn lại. Sửa trên HRM xong thì chọn file mới — web bỏ file cũ, dùng file mới.</span>
      <input type="file" id="bch-fl" accept=".xlsx,.xls"></label>
    <label class="bch-xb"><strong>File "Bảng chấm công" tháng ${ml} xuất từ HRM <span class="st-meta">(không bắt buộc)</span></strong>
      <span class="st-meta">Chọn thêm để web chỉ rõ: ca nào HRM đã xếp nhưng quên chấm công (chỉ cần bổ sung chấm công), ca nào HRM chưa xếp (phải thêm ca). Có nhiều file thì chọn tất cả một lúc.</span>
      <input type="file" id="bch-fc" accept=".xlsx,.xls" multiple></label>
    <div id="bch-cc-kq"></div>
    <div id="bch-nho"></div>
    <div id="bch-sc-kq" class="stack" style="gap:8px"></div>
    <div id="bch-ng-kq"></div></div>`;

// ---- Nghỉ có trừ lương / phạt (bang_cong_hrm_nghi_tinh.js): mỗi ca nghỉ một dòng, Web | HRM | lệch. Chỉ để xem — không tích, không khoá.
const vnd = (n) => (Number(n) || 0).toLocaleString('vi-VN');
const CONG = { co: (h) => `Vẫn có công: ${h.ten}, vào ${h.vao || '?'} – ra ${h.ra}`, thieu_ra: (h) => `Có giờ vào ${h.vao}, thiếu giờ ra`, quen: () => 'Có lịch, không chấm công', khong: () => 'Không có công ca này', khong_ro: () => '' };
const phieuChu = (m) => (m.phieu === 'co' ? `Đã có phiếu trừ ${vnd(m.tien)}đ` : m.phieu === 'chua' ? `Chưa có phiếu trừ ${vnd(m.tien)}đ` : m.phieu === 'khac' ? `Có phiếu trừ cùng ngày ${vnd(m.khacTien)}đ — khác số tiền (web ${vnd(m.tien)}đ)`
  : m.phieu === 'tm' ? 'Trả lương tiền mặt — không lập phiếu trên HRM' : m.tien == null ? 'Chưa tính được tiền trừ (không có lương giờ người thay trong file HRM)' : '');
const gioChu = (n) => (Number(n) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const CONG_X2 = { co: (h) => `Có công: ${h.ten}, vào ${h.vao || '?'} – ra ${h.ra}`, thieu_ra: (h) => `Có giờ vào ${h.vao}, thiếu giờ ra — HRM tính 0 giờ`, quen: () => 'Có lịch, chưa chấm công', khong: () => 'Không có công ca này', khong_ro: () => '' };
const x2Phieu = (i) => (i.phieu === 'co' ? `Đã có phiếu cộng ${vnd(i.tien)}đ` : i.phieu === 'chua' ? `Chưa có phiếu cộng ${vnd(i.tien)}đ` : i.phieu === 'khac' ? `Có phiếu cộng cùng ngày ${vnd(i.khacTien)}đ — khác số tiền (web ${vnd(i.tien)}đ)`
  : i.phieu === 'tm' ? 'Trả tiền mặt — không lập phiếu trên HRM' : i.tien == null ? 'Chưa tính được tiền x2 (không có lương giờ trong file HRM)' : '');
// Một ca được x2: người LÀM (thay / làm thêm) — Web | HRM | lệch
const x2Dong = (i) => html`<div class="bch-i bch-so bch-x2r" data-id="${i.id}" data-lech="${i.lech.join(' ')}">
    <span></span><span class="bch-ng">${dmy(i.d)}</span>
    <span class="bch-c bch-w"><span class="bch-nh">Web</span><strong>${i.code} – ${i.name}</strong><span>${i.cs} · ca ${i.ca} · ${i.thayCho ? `làm thay ${i.thayCho}` : 'làm thêm'}${i.lyDo ? ` (${i.lyDo})` : ''}</span>
      <strong class="bch-x2g">x2 ${gioChu(i.gio)} giờ${i.tien != null ? ` = ${vnd(i.tien)}đ` : ''} — ${i.chiu === 'nguoi_nghi' ? 'trừ vào người nghỉ' : 'quán chịu'}</strong></span>
    <span class="bch-c bch-h"><span class="bch-nh">HRM</span>${CONG_X2[i.hrm.cong](i.hrm) ? html`<span>${CONG_X2[i.hrm.cong](i.hrm)}</span>` : ''}${x2Phieu(i) ? html`<span>${x2Phieu(i)}</span>` : ''}</span>
    <span class="bch-c bch-le">${!i.duyet ? html`<span><span class="pill bch-canh">Chưa duyệt</span></span>` : ''}
      ${i.lech.includes('thieu_cong') ? html`<span><span class="pill bch-tru">HRM chưa có công</span></span><span class="bch-vi">Chưa có công thì ca này chưa có lương, x2 cũng chưa có nền để cộng.</span>` : ''}
      ${i.lech.includes('thieu_phieu') ? html`<span><span class="pill bch-canh">Thiếu phiếu cộng</span></span>` : ''}
      ${i.duyet && !i.lech.length ? html`<span><span class="pill bch-ok">Khớp</span></span>` : ''}</span></div>`;
export function x2Html(N) {
  if (!N || !N.coFile || !N.x2.length) return '';
  const d = N.dem;
  return html`<div id="bch-x2" class="stack" style="gap:8px">
    <h3 style="margin:8px 0 0">Làm thay / làm thêm được x2</h3>
    <div class="st-meta" id="bch-x2-so">Web ghi ${d.x2} ca được x2${d.x2Chua ? ` (${d.x2Chua} ca chưa duyệt)` : ''}. Chỉ để xem, không khoá file phiếu.</div>
    ${d.x2ThieuCong ? html`<div class="alert error" id="bch-x2-cong"><strong>${d.x2ThieuCong} ca được x2 mà HRM chưa có công</strong> của người làm ca đó — thêm ca / bổ sung chấm công trên HRM trước.</div>` : ''}
    ${d.x2ThieuPhieu ? html`<div class="alert warn" id="bch-x2-thieu"><strong>Còn ${d.x2ThieuPhieu} ca x2 HRM chưa có phiếu cộng.</strong> Lập phiếu ở Bước 2 (làm sau cùng).</div>` : html`<div class="alert ok" id="bch-x2-du">HRM đã có đủ phiếu cộng cho các ca x2.</div>`}
    <div id="bch-x2-ds">${N.x2.map(x2Dong)}</div></div>`;
}
const nghiDong = (i, kieu) => html`<div class="bch-i bch-so bch-ngr" data-id="${i.id}" data-lech="${i.lech.join(' ')}">
    <span></span><span class="bch-ng">${dmy(i.d)}</span>
    <span class="bch-c bch-w"><span class="bch-nh">Web</span><strong>${i.code} – ${i.name}</strong><span>${i.cs} · ca ${i.ca} · nghỉ: ${i.lyDo}${i.thay ? ` · thay: ${i.thay}` : ''}</span>
      ${i.x2 ? html`<span class="bch-x2g">Người thay được x2 ${gioChu(i.x2.gio)} giờ — ${i.x2.chiu === 'nguoi_nghi' ? 'trừ vào người nghỉ' : 'quán chịu'}</span>` : ''}
      ${i.muc.map((m) => html`<strong class="bch-mt">${m.loai === 'phat' ? 'Phạt' : 'Trừ'} ${m.tien == null ? '' : `${vnd(m.tien)}đ`}${m.vi ? ` (${m.vi})` : ''}</strong>`)}${i.gioTru ? html`<span class="st-meta">web trừ ${i.gioTru} giờ công</span>` : ''}</span>
    <span class="bch-c bch-h"><span class="bch-nh">HRM</span>${CONG[i.hrm.cong](i.hrm) ? html`<span>${CONG[i.hrm.cong](i.hrm)}</span>` : ''}
      ${i.muc.map((m) => (phieuChu(m) ? html`<span>${phieuChu(m)}</span>` : ''))}${(i.phieuKhac || []).length ? html`<span class="st-meta">Phiếu trừ khác của người này trong tháng: ${i.phieuKhac.map((p) => `${dmy(p.ngay).slice(0, 5)} ${vnd(p.tien)}đ`).join(' · ')}</span>` : ''}</span>
    <span class="bch-c bch-le">${kieu === 'chua' ? html`<span><span class="pill bch-canh">Chưa duyệt</span></span><span class="bch-vi">Duyệt ở Duyệt theo buổi rồi mới biết có trừ / phạt không.</span>` : ''}
      ${i.lech.includes('co_cong') ? html`<span><span class="pill bch-tru">HRM vẫn có công</span></span><span class="bch-vi">Web ghi nghỉ ca này — xem lại bên nào đúng.</span>` : ''}
      ${i.lech.includes('thieu_phieu') ? html`<span><span class="pill bch-canh">Thiếu phiếu trừ</span></span>` : ''}
      ${kieu !== 'chua' && !i.lech.length ? html`<span><span class="pill bch-ok">Khớp</span></span>` : ''}</span></div>`;
export function nghiHtml(N) {
  if (!N || !N.coFile || !(N.tru.length + N.chua.length + N.khong.length)) return '';
  const kCong = N.khong.filter((i) => i.lech.includes('co_cong')), kCon = N.khong.filter((i) => !i.lech.includes('co_cong'));   // ca không trừ mà HRM vẫn có công: đưa lên trên cho anh thấy ngay
  const d = N.dem, lyDo = Object.entries(d.lyDo).map(([k, v]) => `${k} ${v}`).join(' · ');
  return html`<div id="bch-ng" class="stack" style="gap:8px">
    <h3 style="margin:8px 0 0">Nghỉ có trừ lương / phạt</h3>
    <div class="st-meta" id="bch-ng-so">Web ghi ${N.tru.length + N.chua.length + N.khong.length} ca nghỉ: ${d.tru} khoản trừ lương · ${d.phat} khoản phạt · ${d.khong} ca không trừ, không phạt${d.chua ? ` · ${d.chua} ca chưa duyệt` : ''}. Phần này chỉ để xem, không khoá file phiếu.</div>
    ${d.thieuPhieu ? html`<div class="alert warn" id="bch-ng-thieu"><strong>Còn ${d.thieuPhieu} khoản trừ / phạt HRM chưa có phiếu.</strong> Lập phiếu ở Bước 2 (làm sau cùng); xuất lại Báo cáo lương thì dòng đã có phiếu tự chuyển sang "Khớp".</div>`
      : d.tru + d.phat ? html`<div class="alert ok" id="bch-ng-du">HRM đã có đủ phiếu cho ${d.tru + d.phat} khoản trừ / phạt.</div>` : ''}
    ${d.coCong ? html`<div class="alert error" id="bch-ng-cong"><strong>${d.coCong} ca web ghi nghỉ mà HRM vẫn có công</strong> (hoặc có giờ vào) — xem lại bên nào đúng.</div>` : ''}
    ${kCong.length ? html`<div id="bch-ng-congds">${kCong.map((i) => nghiDong(i, 'khong'))}</div>` : ''}
    ${N.chua.length ? html`<div id="bch-ng-chua">${N.chua.map((i) => nghiDong(i, 'chua'))}</div>` : ''}
    <div id="bch-ng-ds">${N.tru.map((i) => nghiDong(i, 'tru'))}</div>
    ${N.khong.length ? html`<details id="bch-ng-khong"><summary style="cursor:pointer;font-weight:700;min-height:44px;line-height:44px">${N.khong.length} ca nghỉ không trừ, không phạt <span class="st-meta">(${lyDo})</span></summary>
      ${kCon.map((i) => nghiDong(i, 'khong'))}</details>` : ''}</div>`;
}

// Dòng đầu: còn bao nhiêu chỗ lệch + số đếm
export const soCaDau = (R) => html`${R.conLech
    ? html`<div class="alert warn" id="bch-sc-con"><strong>Còn ${R.conLech} chỗ lệch ca chưa xử lý.</strong> Anh sửa trên HRM rồi xuất lại Báo cáo lương và chọn lại — dòng đã sửa tự mất. Chỗ nào anh cố ý để nguyên thì tích ô đầu dòng. Hết lệch mới tải được file phiếu ở Bước 2.</div>`
    : html`<div class="alert ok" id="bch-sc-het"><strong>Ca trên HRM và trên web đã khớp.</strong>${R.tongCa ? ` (${R.tongCa} chỗ lệch anh đã xem, để nguyên.)` : ''} Anh làm tiếp Bước 2 được rồi.</div>`}
  ${R.conGio ? html`<div class="st-meta" id="bch-sc-gio"><strong>${R.conGio} ca lệch giờ từ 30 phút</strong> (hai bên đều có ca, giờ vào hoặc giờ ra chênh nhau) — để anh xem, không khoá file phiếu; xem rồi thì tích ô đầu dòng.</div>` : ''}
  <div class="st-meta" id="bch-sc-so">Web ${R.caWeb} ca · HRM ${R.caHrm} ca · khớp ${R.dem.khop}${Object.keys(DEM).filter((k) => R.dem[k]).map((k) => ` · ${DEM[k]} ${R.dem[k]}`)}</div>
  ${!R.coCc && R.dem.thieu_hrm ? html`<div class="st-meta" id="bch-sc-goi">Muốn biết trong ${R.dem.thieu_hrm} ca "web có, HRM chưa có" ca nào HRM đã xếp sẵn, chỉ quên chấm công: chọn thêm file Bảng chấm công ở trên.</div>` : ''}`;

const oWeb = (w) => (w ? html`<span class="bch-c bch-w"><span class="bch-nh">Web</span><strong>${w.cs} · ${w.ca}</strong><span>${w.in ? `${w.in}–${w.out || '?'}` : 'có đi làm'}${w.tm ? ' · trả tiền mặt' : ''}</span></span>`
  : html`<span class="bch-c bch-w bch-0"><span class="bch-nh">Web</span><span>không ghi đi làm</span></span>`);
const oHrm = (h) => (h ? html`<span class="bch-c bch-h"><span class="bch-nh">HRM</span><strong>${h.cs} · ${h.ten}</strong><span>${h.quen ? 'có lịch, chưa chấm công' : `vào ${h.vao || '?'} – ra ${h.ra || '?'}`}</span></span>`
  : html`<span class="bch-c bch-h bch-0"><span class="bch-nh">HRM</span><span>không có ca</span></span>`);
// Một ca: ô tích · ngày · WEB ghi gì · HRM ghi gì · lệch chỗ nào (kèm việc cần làm)
const dong = (i, can) => html`<label class="bch-i bch-so" data-k="${i.k}" data-cs="${i.cs}" data-kieu="${i.kieu}" data-xong="${i.xong ? 1 : 0}">
    <input type="checkbox" class="check" data-lc="${i.k}" ${i.xong ? 'checked' : ''} ${can ? '' : 'disabled'} aria-label="Đã xem, để nguyên">
    <span class="bch-ng">${dmy(i.d)}</span>${oWeb(i.web)}${oHrm(i.hrm)}
    <span class="bch-c bch-le"><span><span class="pill bch-${KIEU[i.kieu][1]}">${KIEU[i.kieu][0]}</span></span><span class="bch-vi">${i.text}</span>${i.ghi ? html`<span class="st-meta">${i.ghi}</span>` : ''}</span></label>`;

export const soCaDemNguoi = (items) => { const x = items.filter((i) => i.xong).length; return x ? `${x}/${items.length} để nguyên` : `${items.length} chỗ lệch`; };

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
            ${can && p.items.length >= 2 ? html`<button type="button" class="btn sm secondary" data-lc-het="${p.e}" ${chua ? '' : 'hidden'}>Để nguyên cả người này</button>` : ''}</span></div>
          ${p.items.map((i) => dong(i, can))}</div>`; })}</div>
      <div class="st-meta" id="bch-sc-rong" hidden>Không có dòng nào khớp bộ lọc.</div>` : ''}
    ${r.thieuRa.length ? html`<div class="alert warn" id="bch-sc-ra"><strong>Ngoài danh sách trên: ${r.thieuRa.length} ca trên HRM có giờ vào nhưng chưa có giờ ra — HRM đang tính 0 giờ.</strong> Web không có người / ca này nên không tự so được; anh xem và bổ sung giờ ra trên HRM:
      ${r.thieuRa.map((x) => html`<div class="bch-th" data-ra="${x.ma}">${x.ma} – ${x.ten} · ${dmy(x.d)} · ${x.cs} · ${x.tenCa} · vào ${x.vao}</div>`)}</div>` : ''}
    ${coRieng ? html`<details id="bch-sc-rieng"><summary style="cursor:pointer;font-weight:700;min-height:36px;line-height:36px">Không tính là lệch — anh xem qua</summary>
      ${nH ? html`<div class="bch-th" data-r="ngoai-hrm"><strong>${r.ngoaiHrm.length} người có ca trên web nhưng không có trong file HRM (${nH} ca)</strong> — HRM không trả lương những ca này: ${r.ngoaiHrm.map((x) => `${x.code} – ${x.name} (${x.so} ca)`).join(' · ')}</div>` : ''}
      ${r.tm ? html`<div class="bch-th" data-r="tm">${r.tm} ca thuộc diện trả tiền mặt — HRM không có công là đúng.</div>` : ''}
      ${nW ? html`<div class="bch-th" data-r="ngoai-web">${r.ngoaiWeb.length} mã chỉ có trên HRM, web không có người này trong Bảng công (${nW} ca): ${r.ngoaiWeb.map((x) => `${x.ma} – ${x.ten} (${x.so} ca)`).join(' · ')}</div>` : ''}
      ${r.quenNghi ? html`<div class="bch-th" data-r="quen">${r.quenNghi} ca HRM có xếp nhưng không ai chấm công, web cũng không ghi đi làm ca đó — nghỉ thật, không có lương, hai bên khớp.</div>` : ''}
      ${r.box ? html`<div class="bch-th" data-r="box">${r.box} ca ở Box trên HRM — web không chấm Box.</div>` : ''}
      ${r.psNgan ? html`<div class="bch-th" data-r="ps">${r.psNgan} ca phát sinh không quá 1 tiếng trên HRM (bấm vào sớm trước giờ ca) — không đem so.</div>` : ''}</details>` : ''}`;
}
