// Chốt tháng › Đối soát lương HRM — thẻ THEO NHÂN VIÊN (chốt lương theo ngày, phần việc 13; anh Tiến chốt 18/12/2026 — bản thiết kế mục 7 "Theo nhân viên"):
// mỗi lần MỘT người, cả tháng, CHỈ XEM (chọn cách xử lý và Chốt ngày làm ở trang ngày). Vẽ: ô chọn người (gõ tên / mã; danh sách có chấm màu người còn việc;
// ‹ Người trước · Người sau › · Người còn việc kế tiếp ›) · khung người (nhãn, Ngày đã chốt x / y, Còn việc) · bảng cả tháng Web | HRM | Chênh · dải ngày ·
// từng ca trong tháng (+ Lịch sử HRM ca này) · khoản ngoài ca · Cộng tháng. Số liệu: bln_nguoi_tinh.js (hàm thuần). Trang gọi: pages/bang_luong_ngay.js.
import { LUONG_LECH } from './bang_luong_ngay_tinh.js?v=2026.12.18.10';
import { html } from './ui.js?v=2026.12.18.10';

const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN');
const h2 = (n) => (Number(n) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const so = (n) => (Number(n) ? vnd(n) : '—');
const dm = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;
const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const NHAN = { tv: ['thử việc · không lương', 'hr'], nv: ['nghỉ việc · không lương', 'hr'], ft: ['lương tháng', 'ft'], tm: ['trả ngoài', 'tm'], kdb: ['kế toán', 'hr'], xem: ['chấm trên HRM', 'ft'] };
const NHAN_CA = { nghi: ['nghỉ', 'ng'], ho: ['làm hộ', 'ho'], x2: ['x2', 'x2'], tc: ['thông ca', 'ho'] };
const DAU = { do: '🔴', cam: '🟠', tim: '🟣' }, TEN_VIEC = { do: 'HRM đổi sau chốt', cam: 'còn chỗ chưa chọn', tim: 'máy sẽ làm / đang làm' };
// ô dải ngày: dấu + chữ (title); lớp CSS riêng vì '—' không dùng làm tên lớp được
const O = { khop: ['✓', 'đã chốt, khớp'], trang: ['', 'chưa chốt'], cam: ['🟠', 'còn chỗ chưa chọn'], tim: ['🟣', 'máy sẽ làm / đang làm'], do: ['🔴', 'HRM đổi sau chốt'], '—': ['—', 'không có ca'], sau: ['', 'chưa tới ngày'] };
const O_LOP = { khop: 'khop', trang: 'trang', cam: 'cam', tim: 'tim', do: 'do', '—': 'khong', sau: 'sau' };
const MAU_VIEC = { khop: 'ok', khop_lai: 'ok', chon: 'ok', c: 'mo', trang: 'mo', cam: 'cam', tim: 'tim', do: 'do' };
const MAU_KH = { xanh: 'ok', tim: 'tim', do: 'do', xam: 'mo' };

export const NGUOI_CSS = `
#bln .bnv-chon{display:flex;gap:8px 12px;align-items:flex-end;flex-wrap:wrap}
#bln .bnv-tim{display:flex;flex-direction:column;gap:3px;font-size:12px;color:#7a6e64;flex:1 1 260px;max-width:380px;min-width:0}
#bln .bnv-tim input{width:100%;font-size:14px}
#bln .bnv-nut{display:flex;gap:6px;flex-wrap:wrap}
#bln #bnv-nguoi{margin-top:12px;display:flex;flex-direction:column;gap:6px}
#bln .bnv-dau{display:flex;justify-content:space-between;gap:6px 16px;flex-wrap:wrap;align-items:baseline;padding:8px 12px;background:#f4ede3;border-radius:8px}
#bln #bnv-ten{font-size:17px;color:#3d3029;overflow-wrap:anywhere}#bln #bnv-chot{font-size:13px;color:#5a4d43;overflow-wrap:anywhere}
#bln .bnv-con ul{margin:4px 0 0;padding-left:20px;display:flex;flex-direction:column;gap:3px;font-size:13px;overflow-wrap:anywhere}
#bln #bnv-viec li.cam{color:#a3540b}#bln #bnv-viec li.tim{color:#5b3fa8}#bln #bnv-viec li.do{color:#b3261e;font-weight:600}
#bln #bnv-viec a,#bln .bnv-ca a[data-den]{color:#2a4f7a}
#bln .bnv-h{margin:10px 0 2px;font-size:15px;color:#3d3029}
#bln table.bnv-thang{min-width:760px}#bln table.bnv-ca{min-width:940px}
#bln .bnv-thang th,#bln .bnv-ca th{white-space:normal;vertical-align:bottom;line-height:1.25}   /* cột hẹp: tiêu đề xuống dòng, không đè cột bên */
#bln .bnv-thang tr[data-ben=hrm] td{background:#f3f7fb}#bln .bnv-thang tr[data-ben=chenh] td{background:#faf6f0}
#bln .bnv-nho{font-weight:400;font-size:11px;color:#7a6e64;white-space:normal}
#bln .bnv-dai{display:flex;flex-wrap:wrap;gap:4px}
#bln .bnv-o{font:inherit;min-width:40px;flex:0 0 auto;border-radius:8px;padding:3px 2px;text-align:center;font-size:12px;border:1px solid #e3dccf;background:#fff;color:#8a7f74;cursor:pointer;line-height:1.25}
#bln .bnv-o b{display:block;font-size:13px}#bln .bnv-o i{display:block;font-style:normal;font-size:10.5px;color:#a02a1f;font-weight:600}
#bln .bnv-o.khop{background:#e9f6ec;border-color:#a9d8b4;color:#22663a}#bln .bnv-o.cam{background:#fff1e0;border-color:#f0b46a;color:#8a4b00}
#bln .bnv-o.tim{background:#f1ecfb;border-color:#c2b1e6;color:#5b3fa8}#bln .bnv-o.do{background:#fdeceb;border-color:#f1b3ad;color:#a02a1f}
#bln .bnv-o.khong{background:#f4f1ec;color:#b3a99e}#bln .bnv-o.sau{border-style:dashed;color:#b3a99e}
#bln .bnv-ca tr.sang td{background:#fff6c8 !important}#bln .bnv-ca tr.kh td{background:#fbf8f3}
#bln .tim{color:#5b3fa8;font-weight:600}
`;

export const tenNguoi = (p) => `${p.ma ? `${p.ma} – ` : ''}${p.ten || ''}`;
export const demChu = (list) => { const k = list.filter((p) => p.viec).length; return `${list.length} người · ${k ? `${k} người còn việc` : 'không ai còn việc'}`; };
// danh sách thả xuống của ô tên: người còn việc có chấm màu (đỏ · cam · tím), thứ tự như dsNguoi (người còn việc trước, rồi theo mã)
export const dsHtml = (list) => html`${list.map((p) => html`<option value="${tenNguoi(p)}">${p.viec ? `${DAU[p.viec]} ${TEN_VIEC[p.viec]}` : ''}</option>`)}`;

// ---- ô chọn người (vẽ một lần; đổi người chỉ vẽ lại khung người — ô tên giữ nguyên chữ đang gõ)
const chonHtml = (list, p) => html`<div class="bnv-chon">
  <label class="bnv-tim"><span>Nhân viên (gõ tên hoặc mã)</span><input class="input sm" id="bnv-q" list="bnv-ds" placeholder="Gõ tên hoặc mã nhân viên" autocomplete="off" value="${p ? tenNguoi(p) : ''}"></label>
  <datalist id="bnv-ds">${dsHtml(list)}</datalist>
  <div class="bnv-nut"><button type="button" class="btn sm secondary" id="bnv-truoc" ${list.length > 1 ? '' : 'disabled'}>‹ Người trước</button><button type="button" class="btn sm secondary" id="bnv-sau" ${list.length > 1 ? '' : 'disabled'}>Người sau ›</button>
    <button type="button" class="btn sm" id="bnv-ke" ${list.some((x) => x.viec) ? '' : 'disabled'}>Người còn việc kế tiếp ›</button></div>
  <span class="bln-chu" id="bnv-dem">${demChu(list)}</span></div>`;

const chenhO = (c) => (c == null ? html`<span class="mo">—</span>` : !Number(c) ? html`<span class="mo">0</span>`
  : html`<span class="${Math.abs(c) < LUONG_LECH ? 'mo' : c < 0 ? 'am' : 'duong'}">${c > 0 ? '+' : '−'}${vnd(Math.abs(c))}</span>`);
const chenhN = (c, f = String) => (c == null ? html`<span class="mo">—</span>` : !Number(c) ? html`<span class="mo">0</span>` : html`<span class="${c < 0 ? 'am' : 'duong'}">${c > 0 ? '+' : '−'}${f(Math.abs(c))}</span>`);
const conChu = (ds) => (ds.length > 8 ? `${ds.slice(0, 8).map(dm).join(', ')}… (${ds.length} ngày)` : ds.map(dm).join(', '));

const viecHtml = (v) => (!v.length ? html`<div id="bnv-het" class="ok">✓ Không còn việc</div>`
  : html`<div class="bnv-con"><strong>Còn việc (${v.length})</strong> <span class="bln-chu">— chọn cách xử lý và Chốt ngày ở trang ngày</span>
    <ul id="bnv-viec">${v.map((x) => html`<li data-d="${x.d}" data-mau="${x.mau}" class="${x.mau}"><a href="#" data-den="${x.d}" title="Sang trang ngày ${dm(x.d)}">${dm(x.d)}</a> · ${x.chu}</li>`)}</ul></div>`);

// ---- bảng cả tháng tới nay: Web (phiếu ca) | HRM (file Báo cáo lương) | Chênh (HRM − Web)
const thangHtml = (t, o) => {
  const w = t.web, h = t.hrm, c = t.chenh, ft = c === 'lương tháng';
  const luongW = w.luong == null ? html`<span class="mo">${ft ? 'lương tháng' : '?'}</span>` : vnd(w.luong);
  const quen = (q) => (q?.n ? html`${q.n} lần<div class="bnv-nho">${vnd(q.tien)}</div>` : html`<span class="mo">0</span>`);
  const nhanDong = (ten, phu) => html`<td class="t"><b>${ten}</b> <span class="bln-chu">${phu}</span></td>`;
  const chenh = ft ? html`<td class="bln-giua" colspan="9">lương tháng — không tính chênh</td>` : !c ? html`<td class="bln-giua" colspan="9">chưa có số HRM để so</td>`
    : html`<td>${chenhN(c.ca)}</td><td>${chenhN(c.gio, h2)}</td><td>${chenhO(c.luong)}</td><td>${chenhO(c.phat)}</td><td>${chenhO(c.cong)}</td><td>${chenhO(c.tru)}</td><td></td><td>${chenhO(c.tc)}</td><td><b>${chenhO(c.thuc)}</b></td>`;
  return html`<table class="bln-t bnv-thang" id="bnv-thang"><colgroup>${[14, 7, 8, 10, 8.5, 8.5, 8.5, 10.5, 10, 15].map((x) => html`<col style="width:${x}%">`)}</colgroup>
    <thead><tr><th class="t"></th><th>Số ca</th><th>Giờ</th><th>Lương</th><th>Phạt</th><th>Cộng</th><th>Trừ</th><th>Thiếu check in / check out<div class="bnv-nho">20.000đ / lần</div></th><th>Tiền ăn thông ca</th><th>Thực nhận</th></tr></thead>
    <tbody><tr data-ben="web">${nhanDong('Web', 'phiếu ca')}<td>${w.ca}</td><td>${h2(w.gio)}</td><td>${luongW}</td><td>${so(w.phat)}</td><td>${so(w.cong)}</td><td>${so(w.tru)}</td><td><span class="mo">—</span></td><td>${so(w.tc)}</td><td><b>${w.thuc == null ? luongW : vnd(w.thuc)}</b></td></tr>
      <tr data-ben="hrm">${h ? html`<td class="t"><b>HRM</b> <span class="bln-chu">file Báo cáo lương</span>${h.tm ? html`<div class="bnv-nho">gồm tiền mặt đã trả ${h.tm.ca} ca · ${vnd(h.tm.tien)}đ</div>` : ''}</td>
        <td>${h.ca}</td><td>${h2(h.gio)}</td><td>${vnd(h.luong)}</td><td>${so(h.phat)}</td><td>${so(h.cong)}</td><td>${so(h.tru)}</td><td>${quen(h.quen)}</td><td>${so(h.tc)}</td><td><b>${vnd(h.thuc)}</b></td>`
        : html`${nhanDong('HRM', 'file Báo cáo lương')}<td class="bln-giua" colspan="9">${o.coL ? 'không có trong file HRM' : 'chưa có file Báo cáo lương HRM'}</td>`}</tr>
      <tr data-ben="chenh">${nhanDong('Chênh', 'HRM − Web')}${chenh}</tr></tbody></table>`;
};

// ---- dải ngày của người: ✓ đã chốt khớp · trắng chưa chốt · cam / tím / đỏ theo việc · "—" không có ca · viền đứt chưa tới ngày; "sửa" = HRM từng đổi sau chốt
const daiHtml = (dai) => html`<div class="bnv-dai" id="bnv-dai" aria-label="Các ngày trong tháng của người này">${dai.map((x) => {
  const [dau, ten] = O[x.o] || ['', ''], thu = THU[new Date(`${x.d}T00:00:00Z`).getUTCDay()];
  return html`<button type="button" class="bnv-o ${O_LOP[x.o] || ''}" data-dai="${x.d}" data-o="${x.o}" title="${thu} ${dm(x.d)}: ${ten}${x.sua ? ' · HRM từng đổi sau chốt' : ''}"><b>${x.d.slice(8)}</b>${dau || ' '}${x.sua ? html`<i>sửa</i>` : ''}</button>`; })}</div>`;

// ---- từng ca trong tháng
const caCs = (c) => `${c.ca ? `Ca ${String(c.ca).toLowerCase()}` : 'không theo ca'} · ${c.cs}`;
const tagCa = (c) => html`${(c.nhan || []).filter((n) => NHAN_CA[n]).map((n) => html` <span class="bln-tag ${NHAN_CA[n][1]}">${NHAN_CA[n][0]}</span>`)}${c.kieu === 'hrm'
  ? html` <span class="bln-tag hr">không có ca trên web</span>` : ''}${c.kieu === 'khoan' ? html` <span class="bln-tag hr">không theo ca</span>` : ''}`;
const gioO = (g) => html`${g.w == null ? html`<span class="mo">—</span>` : h2(g.w)} / ${g.h == null ? html`<span class="mo">—</span>` : h2(g.h)}`;
const luongO = (v, nhan) => (v != null ? vnd(v) : html`<span class="${nhan.includes('tm') ? 'red' : 'mo'}">${nhan.includes('ft') ? 'lương tháng' : nhan.includes('tm') ? 'chưa ghi' : '—'}</span>`);
const tcO = (tc) => (!tc?.tien && tc?.hrmKhac == null ? '' : html`${tc.tien ? html`${vnd(tc.tien)}<div class="bnv-nho">${tc.nguon === 'hrm' ? 'HRM tự cộng' : 'phiếu cộng'}</div>` : ''}${tc.hrmKhac != null
  ? html`<div class="do">HRM ghi ${vnd(tc.hrmKhac)}</div>` : ''}`);
const viecO = (v) => html`<span class="${MAU_VIEC[v.mau] || ''}">${v.mau === 'chon' ? `✓ ${v.chu}` : v.chu}</span>${v.mau === 'cam' ? html` <span class="bln-chu">· chọn ở trang ngày</span>` : ''}`;
const dongCa = (c) => html`<tr data-d="${c.d}" data-dong="${c.dong}" class="${c.viec.mau}"><td class="t"><a href="#" data-den="${c.d}" title="Sang trang ngày ${dm(c.d)}">${dm(c.d)}</a> · ${caCs(c)}${tagCa(c)}${c.ghi
  ? html`<div class="bln-ghi${c.do ? ' do' : ''}">${c.ghi}</div>` : ''}</td>
  <td>${gioO(c.gio)}</td><td>${luongO(c.luong, c.nhan || [])}</td><td>${c.hrm == null ? html`<span class="mo">—</span>` : vnd(c.hrm)}</td><td>${tcO(c.tc)}</td><td>${c.chenh == null ? '' : chenhO(c.chenh)}</td>
  <td class="${c.chot ? 'ok' : 'mo'}">${c.chot ? '🔒 đã chốt' : 'chưa chốt'}</td><td class="t">${viecO(c.viec)}${c.ls?.length ? html`<div class="bln-lsd"><b>Lịch sử HRM ca này:</b> ${c.ls.map((l) => l.chu).join(' · ')} ·
    <a href="#" data-den="${c.d}">Lịch sử sửa HRM ngày ${dm(c.d)}</a></div>` : ''}</td></tr>`;
const dongKh = (k) => { const dau = k.cong ? '+' : '−', lop = k.cong ? 'duong' : 'am';
  return html`<tr class="kh" data-kh="${k.id}"><td class="t">${dm(k.d)} · ${k.cs} · <b>khoản ${k.cong ? 'cộng' : 'trừ'} ngoài ca</b>${k.ly_do ? html`<div class="bln-ghi">${k.ly_do}</div>` : ''}</td><td></td>
    <td class="${lop}">${dau}${vnd(k.tien)}</td><td>${k.o?.tren ? html`<span class="${lop}">${dau}${vnd(k.tien)}</span>` : html`<span class="mo">—</span>`}</td><td></td><td></td><td></td>
    <td class="t"><span class="${MAU_KH[k.o?.mau] || 'mo'}">${k.o?.chu || ''}</span></td></tr>`; };
const dongTong = (t) => { const w = t.web, h = t.hrm, c = t.chenh;
  return html`<tr class="tg"><td class="t">Cộng tháng</td><td>${h2(w.gio)} / ${h ? h2(h.gio) : '—'}</td><td>${w.thuc == null ? html`<span class="mo">${c === 'lương tháng' ? 'lương tháng' : '?'}</span>` : vnd(w.thuc)}</td>
    <td>${h ? vnd(h.thuc) : '—'}</td><td>${so(w.tc)}${h && h.tc !== w.tc ? html`<div class="do">HRM ${vnd(h.tc)}</div>` : ''}</td><td>${c && typeof c === 'object' ? chenhO(c.thuc) : ''}</td><td></td><td></td></tr>`; };
const caHtml = (p) => html`<table class="bln-t bnv-ca" id="bnv-ca"><colgroup>${[26, 8.5, 9, 9, 9.5, 7.5, 7.5, 23].map((x) => html`<col style="width:${x}%">`)}</colgroup>
  <thead><tr><th class="t">Ngày · ca · cơ sở</th><th>Giờ web / HRM</th><th>Lương web</th><th>HRM thực nhận</th><th>Tiền ăn thông ca</th><th>Chênh</th><th>Chốt</th><th class="t">Việc</th></tr></thead>
  <tbody>${p.ca.length ? p.ca.map(dongCa) : html`<tr><td class="bln-giua" colspan="8">Chưa có ca nào trong tháng.</td></tr>`}${p.khoan.map(dongKh)}${dongTong(p.thang)}</tbody></table>`;

// ---- khung một người (p = motNguoi). o = { coL: đã có file Báo cáo lương HRM, n: số người trong tháng, ml: 'MM/YYYY' }
export function nguoiHtml(p, o = {}) {
  if (!p) return html`<div class="st-meta" id="bnv-trong">${o.n ? 'Chọn một người ở ô trên.' : `Tháng ${o.ml || ''} chưa có ai trong bảng ca.`}</div>`;
  return html`<div id="bnv-nguoi" data-g="${p.g}">
    <div class="bnv-dau"><div id="bnv-ten"><strong>${tenNguoi(p)}</strong>${p.nhan.filter((n) => NHAN[n]).map((n) => html` <span class="bln-tag ${NHAN[n][1]}">${NHAN[n][0]}</span>`)}</div>
      <div id="bnv-chot">Ngày đã chốt <b>${p.chot.x} / ${p.chot.y}</b>${p.chot.con.length ? html` · <span class="mo">còn ${conChu(p.chot.con)}</span>` : ''}</div></div>
    ${viecHtml(p.viec)}
    <h3 class="bnv-h">Cả tháng tới nay</h3><div class="bln-cuon">${thangHtml(p.thang, o)}</div>
    <h3 class="bnv-h">Từng ngày <span class="bln-chu" style="font-weight:400">— bấm một ngày để xuống ca của ngày đó</span></h3>${daiHtml(p.dai)}
    <h3 class="bnv-h">Từng ca trong tháng</h3><div class="bln-cuon">${caHtml(p)}</div>
    <div class="bln-chu">Lương web · HRM thực nhận · Chênh = lương theo giờ + cộng − trừ − phạt, không tính tiền ăn thông ca (cột riêng). Khoản cộng / trừ ngoài ca (thêm ở thẻ Cuối tháng)
      ghi riêng ở cuối bảng; dòng Cộng tháng gồm cả khoản. Bấm ngày để sang trang ngày đó — chọn cách xử lý và Chốt ngày làm ở trang ngày.</div></div>`;
}

// ---- cả thẻ: ô chọn người + khung người
export const nvHtml = ({ list = [], p = null, coL = false, ml = '' } = {}) => html`<div id="bnv">${chonHtml(list, p)}<div id="bnv-nguoiw">${nguoiHtml(p, { coL, n: list.length, ml })}</div></div>`;
