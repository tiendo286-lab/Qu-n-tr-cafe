// Chốt tháng › Đối soát lương HRM — thẻ THEO NHÂN VIÊN (chốt lương theo ngày, phần việc 13; anh Tiến chốt 18/12/2026 — bản thiết kế mục 7 "Theo nhân viên"):
// mỗi lần MỘT người, cả tháng, CHỈ XEM (chọn cách xử lý và Chốt ngày làm ở trang ngày). Vẽ: ô chọn người (gõ tên / mã; danh sách có chấm màu người còn việc;
// ‹ Người trước · Người sau › · Người còn việc kế tiếp ›) · khung người (Ngày đã chốt x / y, Còn việc, bảng cả tháng Web | HRM | Chênh) · khung dải 31 ngày + chú thích ·
// từng ca trong tháng (+ Lịch sử HRM ca này) · khoản ngoài ca · Cộng tháng. Trình bày theo bản vẽ khung "Theo nhân viên" (22/12: làm giống hệt bản vẽ).
// Số liệu: bln_nguoi_tinh.js (hàm thuần). Trang gọi: pages/bang_luong_ngay.js.
import { LUONG_LECH } from './bang_luong_ngay_tinh.js?v=2026.12.22.11';
import { html } from './ui.js?v=2026.12.22.11';

const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN');
const h2 = (n) => (Number(n) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const h1 = (n) => (Number(n) || 0).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 2 });   // giờ như bản vẽ: 7,5 · 75,0
const so = (n) => (Number(n) ? vnd(n) : '—');
const dm = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;
const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const thuDm = (d) => `${THU[new Date(`${d}T00:00:00Z`).getUTCDay()]} ${dm(d)}`;
const NHAN = { tv: 'thử việc · không lương', nv: 'nghỉ việc · không lương', ft: 'lương tháng', tm: 'trả ngoài', kdb: 'kế toán', xem: 'chấm trên HRM' };
const NHAN_CA = { nghi: ['nghỉ', 'ng'], ho: ['làm hộ', 'ho'], x2: ['x2', 'x2'], tc: ['thông ca', 'ho'] };
const DAU = { do: '🔴', cam: '🟠', tim: '🟣' }, TEN_VIEC = { do: 'HRM đổi sau chốt', cam: 'còn chỗ chưa chọn', tim: 'máy sẽ làm / đang làm' };
// ô dải ngày: chữ trong ô + chữ khi rê chuột; lớp CSS riêng vì '—' không dùng làm tên lớp được
const O = { khop: ['✓', 'đã chốt, khớp'], trang: ['', 'chưa chốt'], cam: ['cam', 'còn chỗ chưa chọn cách xử lý'], tim: ['máy', 'việc máy'], do: ['đổi', 'HRM đổi sau chốt, chưa xử lý'], '—': ['—', 'không có ca'], sau: ['', 'chưa tới ngày'] };
const O_LOP = { khop: 'khop', trang: 'trang', cam: 'cam', tim: 'tim', do: 'do', '—': 'khong', sau: 'sau' };
const MAU_VIEC = { khop: 'ok', khop_lai: 'ok', chon: 'ok', c: 'mo', trang: 'mo', cam: 'cam', tim: 'tim', do: 'do' };
const MAU_KH = { xanh: 'ok', tim: 'tim', do: 'do', xam: 'mo' };

export const NGUOI_CSS = `
#bln #bln-nvw{background:none;border:0;padding:0;margin:4px 0 0;box-shadow:none}
#bln #bnv{color:#2a1f17}
#bln #bnv h3,#bln #bnv .btn{text-transform:none;letter-spacing:0}
#bln .bnv-the{background:#fffdf9;border:1px solid #eadfce;border-radius:12px;padding:14px 18px;margin:0 0 14px}
#bln .bnv-chon{display:flex;gap:8px 10px;align-items:center;flex-wrap:wrap}
#bln .bnv-nhan{font-size:13px;font-weight:700;color:#5a4d43}
#bln .bnv-o-ten{position:relative;flex:0 1 330px;min-width:0}
#bln .bnv-o-ten input{width:100%;font-size:15px;font-weight:600;padding:8px 30px 8px 28px;border-radius:8px;border:1px solid #d8cbb8;background:#fff;color:#2a1f17;box-sizing:border-box}
#bln .bnv-o-ten input::-webkit-calendar-picker-indicator{opacity:0;cursor:pointer}
#bln .bnv-o-ten .mui{position:absolute;right:11px;top:50%;transform:translateY(-50%);pointer-events:none;color:#7a6e64;font-size:12px}
#bln #bnv-cham{position:absolute;left:11px;top:50%;transform:translateY(-50%);width:9px;height:9px;border-radius:50%;pointer-events:none;background:transparent}
#bln #bnv-cham.tim{background:#6d4bc2}#bln #bnv-cham.cam{background:#e08a1e}#bln #bnv-cham.do{background:#c9302c}
#bln .bnv-nut{display:flex;gap:8px;flex-wrap:wrap}
#bln #bnv .bnv-nut .btn{font-size:13.5px;font-weight:700;padding:7px 14px;border-radius:8px;border:1px solid #d8cbb8;background:#fff;color:#2a1f17;box-shadow:none}
#bln #bnv .bnv-nut .btn#bnv-ke{background:#9a5a2c;border-color:#9a5a2c;color:#fff}
#bln #bnv .bnv-nut .btn:disabled{opacity:.5}
#bln .bnv-dem{font-size:13px;color:#5a4d43}
#bln .bnv-goi{font-size:12.5px;color:#7a6e64;margin-top:8px;line-height:1.45}
#bln .bnv-goi .cam{color:#a3540b;font-weight:700}#bln .bnv-goi .tim{color:#5b3fa8;font-weight:700}#bln .bnv-goi .do{color:#b3261e;font-weight:700}
#bln #bnv-nguoi{display:flex;flex-direction:column;gap:0}
#bln .bnv-dau{display:flex;justify-content:space-between;gap:6px 16px;flex-wrap:wrap;align-items:baseline;margin-bottom:10px}
#bln #bnv-ten{overflow-wrap:anywhere}#bln #bnv-ten strong{font-size:22px;font-weight:800;color:#2a1f17}
#bln #bnv-ten .phu{font-size:13px;color:#7a6e64;font-weight:400}
#bln #bnv-chot{font-size:13.5px;color:#2a1f17;overflow-wrap:anywhere}#bln #bnv-chot .mo{color:#5a4d43}
#bln .bnv-con{margin:0 0 12px;font-size:13.5px}#bln .bnv-con>strong{display:block;font-size:13px;margin-bottom:3px}
#bln #bnv-viec{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px;overflow-wrap:anywhere}
#bln #bnv-viec li{color:#5a4d43}#bln #bnv-viec li .vc{font-weight:600}
#bln #bnv-viec li.cam .vc{color:#a3540b}#bln #bnv-viec li.tim .vc{color:#5b3fa8}#bln #bnv-viec li.do .vc{color:#b3261e}
#bln #bnv-viec a,#bln .bnv-ca a[data-den]{color:#9a5a2c;text-decoration:underline;font-weight:600}
#bln #bnv-het{margin:0 0 12px}
#bln .bnv-bang{border:1px solid #eadfce;border-radius:10px;background:#fff}
#bln .bnv-bang table.bln-t{font-size:13px}
#bln .bnv-bang .bln-t th{background:#f4ece0;color:#3d3029;font-size:12.5px;font-weight:700;padding:9px 10px;border-bottom:1px solid #eadfce}
#bln .bnv-bang .bln-t td{padding:8px 10px;border-bottom:1px solid #f0e8dc}
#bln .bnv-bang .bln-t tr:last-child td{border-bottom:0}
#bln table.bnv-thang{min-width:820px}#bln table.bnv-ca{min-width:960px}
#bln .bnv-thang th,#bln .bnv-ca th{white-space:normal;vertical-align:bottom;line-height:1.25}   /* cột hẹp: tiêu đề xuống dòng, không đè cột bên */
#bln .bnv-thang tr[data-ben=hrm] td{background:#eef4fa}#bln .bnv-thang tr[data-ben=chenh] td{background:#fffdf9}
#bln .bnv-thang tr[data-ben=chenh] td .am,#bln .bnv-thang tr[data-ben=chenh] td .duong{font-weight:700}
#bln .bnv-nho{font-weight:400;font-size:11px;color:#7a6e64;white-space:normal}
#bln .bnv-ghi{font-size:12px;color:#7a6e64;margin-top:8px;line-height:1.45}
#bln .bnv-hang{display:flex;justify-content:space-between;align-items:baseline;gap:4px 16px;flex-wrap:wrap;margin:0 0 10px}
#bln .bnv-hang h3{margin:0;font-size:17px;font-weight:800;color:#2a1f17}
#bln .bnv-hang .goi{font-size:12.5px;color:#7a6e64}
#bln .bnv-dai{display:flex;flex-wrap:wrap;gap:3px}
#bln .bnv-o{font:inherit;flex:1 1 0;min-width:26px;max-width:44px;border-radius:7px;padding:4px 1px 3px;text-align:center;font-size:10.5px;border:1px solid #e0d8cc;background:#fff;color:#8a7f74;cursor:pointer;line-height:1.2}
#bln .bnv-o b{display:block;font-size:12.5px;font-weight:700}#bln .bnv-o span{display:block;min-height:12px;font-weight:600}
#bln .bnv-o.khop{background:#e9f6ec;border-color:#b5dcbf;color:#1f6b33}#bln .bnv-o.cam{background:#fff1e0;border-color:#f0b46a;color:#8a4b00}
#bln .bnv-o.tim{background:#f1ecfb;border-color:#c9b8ee;color:#5b3fa8}#bln .bnv-o.do{background:#fdeceb;border-color:#f1b3ad;color:#a02a1f}
#bln .bnv-o.khong{background:#f4f1ec;border-color:#e6e0d6;color:#a89d92}#bln .bnv-o.sau{border-style:dashed;background:transparent;color:#bdb3a8}
#bln .bnv-o.trang{color:#5a4d43}
#bln .bnv-o.sua{border:2px solid #4f9a5f;background:#eef8f0;color:#1f6b33}
#bln .bnv-chu{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;margin-top:10px;font-size:12px;color:#5a4d43}
#bln .bnv-chu .c{display:inline-block;min-width:16px;padding:0 6px;border-radius:999px;border:1px solid #e0d8cc;background:#fff;font-size:11px;font-weight:600;text-align:center;line-height:17px;margin-right:4px}
#bln .bnv-chu .c.khop{background:#e9f6ec;border-color:#b5dcbf;color:#1f6b33}#bln .bnv-chu .c.trang{width:16px;height:16px;padding:0;border-radius:50%;vertical-align:-4px}
#bln .bnv-chu .c.cam{background:#fff1e0;border-color:#f0b46a;color:#8a4b00}#bln .bnv-chu .c.tim{background:#f1ecfb;border-color:#c9b8ee;color:#5b3fa8}
#bln .bnv-chu .c.do{background:#fdeceb;border-color:#f1b3ad;color:#a02a1f}#bln .bnv-chu .c.sua{border:2px solid #4f9a5f;background:#eef8f0;color:#1f6b33;line-height:15px}
#bln .bnv-chu .c.khong{background:#f4f1ec;color:#a89d92}
#bln .bnv-ca td.t{white-space:normal}
#bln .bnv-ca td.bnv-gio{text-align:left}
#bln .bnv-ca tr.tim td{background:#f7f3ff}#bln .bnv-ca tr.khop_lai td,#bln .bnv-ca tr.co-ls td{background:#f3faf4}
#bln .bnv-ca tr.cam td{background:#fff8ee}#bln .bnv-ca tr.do td{background:#fdf3f2}
#bln .bnv-ca tr.sang td{background:#fff6c8 !important}#bln .bnv-ca tr.kh td{background:#fbf8f3}
#bln .bnv-ca td.chot{text-align:left;color:#7a6e64}#bln .bnv-ca td.chot.chua{color:#a3540b;font-weight:700}
#bln .bnv-ca .bnv-ls{font-size:11.5px;color:#5c5148;line-height:1.4;margin-top:3px}#bln .bnv-ca .bnv-ls b{color:#3d3029}
#bln .bnv-ca tr.bnv-khtrong td{color:#5a4d43;font-size:12.5px;text-align:left}
#bln .bnv-ca tr.tg td{font-size:13px;background:#faf6f0;font-weight:700;letter-spacing:0;border-top:1px solid #eadfce}
#bln .tim{color:#5b3fa8;font-weight:600}
@media (max-width:600px){#bln .bnv-the{padding:12px}#bln .bnv-o-ten{flex:1 1 100%}#bln .bnv-o{min-width:30px}#bln .bnv-dai{gap:4px}}
`;

export const tenNguoi = (p) => `${p.ma ? `${p.ma} – ` : ''}${p.ten || ''}`;
export const demChu = (list) => { const k = list.filter((p) => p.viec).length; return `${list.length} người · ${k ? `${k} người còn việc` : 'không ai còn việc'}`; };
const thuChu = (list, g) => { const i = list.findIndex((x) => x.g === g); return i < 0 ? '' : ` · đang xem người thứ ${i + 1}`; };
// danh sách thả xuống của ô tên: người còn việc có chấm màu (đỏ · cam · tím), thứ tự như dsNguoi (người còn việc trước, rồi theo mã)
export const dsHtml = (list) => html`${list.map((p) => html`<option value="${tenNguoi(p)}">${p.viec ? `${DAU[p.viec]} ${TEN_VIEC[p.viec]}` : ''}</option>`)}`;
// đổi người mà không vẽ lại ô chọn (ô tên giữ chữ đang gõ): chấm màu trong ô tên + "đang xem người thứ K" — trang gọi sau mỗi lần đổi người / nạp lại danh sách
export const veChon = (list, g, root = document) => { const c = root.querySelector('#bnv-cham'), t = root.querySelector('#bnv-thu'), p = list.find((x) => x.g === g);
  if (c) c.className = p?.viec || ''; if (t) t.textContent = thuChu(list, g); };

// ---- ô chọn người (vẽ một lần; đổi người chỉ vẽ lại khung người — ô tên giữ nguyên chữ đang gõ)
const chonHtml = (list, p) => { const vi = p ? list.find((x) => x.g === p.g)?.viec || '' : ''; return html`<div class="bnv-the"><div class="bnv-chon">
  <span class="bnv-nhan">Nhân viên</span>
  <span class="bnv-o-ten"><span id="bnv-cham" class="${vi}"></span><input class="input sm" id="bnv-q" list="bnv-ds" placeholder="Gõ tên hoặc mã nhân viên" aria-label="Nhân viên (gõ tên hoặc mã)" autocomplete="off" value="${p ? tenNguoi(p) : ''}"><span class="mui">▾</span></span>
  <datalist id="bnv-ds">${dsHtml(list)}</datalist>
  <div class="bnv-nut"><button type="button" class="btn sm secondary" id="bnv-truoc" ${list.length > 1 ? '' : 'disabled'}>‹ Người trước</button><button type="button" class="btn sm secondary" id="bnv-sau" ${list.length > 1 ? '' : 'disabled'}>Người sau ›</button>
    <button type="button" class="btn sm" id="bnv-ke" ${list.some((x) => x.viec) ? '' : 'disabled'}>Người còn việc kế tiếp ›</button></div>
  <span class="bnv-dem"><span id="bnv-dem">${demChu(list)}</span><span id="bnv-thu">${p ? thuChu(list, p.g) : ''}</span></span></div>
  <div class="bnv-goi">Bấm ô tên: gõ tìm tên hoặc mã; danh sách thả xuống có chấm màu cho người còn việc (<span class="cam">cam</span> · <span class="tim">tím</span> · <span class="do">đỏ</span>), người còn việc xếp trước. Mỗi lần chỉ hiện một người.</div></div>`; };

const chenhO = (c) => (c == null ? html`<span class="mo">—</span>` : !Number(c) ? html`<span class="mo">0</span>`
  : html`<span class="${Math.abs(c) < LUONG_LECH ? 'mo' : c < 0 ? 'am' : 'duong'}">${c > 0 ? '+' : '−'}${vnd(Math.abs(c))}</span>`);
const chenhRong = (c) => (c == null || !Number(c) ? '' : chenhO(c));   // dòng Chênh / cột Chênh: số 0 để trống như bản vẽ
const chenhN = (c, f = String) => (c == null || !Number(c) ? '' : html`<span class="${c < 0 ? 'am' : 'duong'}">${c > 0 ? '+' : '−'}${f(Math.abs(c))}</span>`);
const conChu = (ds) => (ds.length > 8 ? `${ds.slice(0, 8).map(dm).join(', ')}… (${ds.length} ngày)` : ds.map(dm).join(', '));

const viecHtml = (v) => (!v.length ? html`<div id="bnv-het" class="ok">✓ Không còn việc</div>`
  : html`<div class="bnv-con"><strong>Còn việc</strong>
    <ul id="bnv-viec">${v.map((x) => html`<li data-d="${x.d}" data-mau="${x.mau}" class="${x.mau}"><a href="#" data-den="${x.d}" title="Sang trang ngày ${dm(x.d)}">${dm(x.d)}</a> · <span class="vc">${x.chu}</span></li>`)}</ul></div>`);

// ---- bảng cả tháng tới nay: Web (phiếu ca) | HRM (file Báo cáo lương) | Chênh (HRM − Web)
const thangHtml = (t, o) => {
  const w = t.web, h = t.hrm, c = t.chenh, ft = c === 'lương tháng';
  const luongW = w.luong == null ? html`<span class="mo">${ft ? 'lương tháng' : '?'}</span>` : vnd(w.luong);
  const quen = (q) => (q?.n ? html`${q.n} lần<div class="bnv-nho">${vnd(q.tien)}</div>` : '—');
  const nhanDong = (ten, phu) => html`<td class="t"><b>${ten} (${phu})</b></td>`;
  const chenh = ft ? html`<td class="bln-giua" colspan="9">lương tháng — không tính chênh</td>` : !c ? html`<td class="bln-giua" colspan="9">chưa có số HRM để so</td>`
    : html`<td>${chenhN(c.ca)}</td><td>${chenhN(c.gio, h2)}</td><td>${chenhRong(c.luong)}</td><td>${chenhRong(c.phat)}</td><td>${chenhRong(c.cong)}</td><td>${chenhRong(c.tru)}</td><td></td><td>${chenhRong(c.tc)}</td><td>${chenhRong(c.thuc)}</td>`;
  return html`<table class="bln-t bnv-thang" id="bnv-thang"><colgroup>${[18, 6, 6.5, 10, 8.5, 7.5, 7.5, 14, 10, 12].map((x) => html`<col style="width:${x}%">`)}</colgroup>
    <thead><tr><th class="t">Cả tháng tới nay</th><th>Số ca</th><th>Giờ</th><th>Lương</th><th>Phạt</th><th>Cộng</th><th>Trừ</th><th>Quên chấm công<div class="bnv-nho">Thiếu check in / check out · 20.000đ / lần</div></th><th>Tiền ăn thông ca</th><th>Thực nhận</th></tr></thead>
    <tbody><tr data-ben="web">${nhanDong('Web', 'phiếu ca')}<td>${w.ca}</td><td>${h1(w.gio)}</td><td>${luongW}</td><td>${so(w.phat)}</td><td>${so(w.cong)}</td><td>${so(w.tru)}</td><td>—</td><td>${so(w.tc)}</td><td><b>${w.thuc == null ? luongW : vnd(w.thuc)}</b></td></tr>
      <tr data-ben="hrm">${h ? html`<td class="t"><b>HRM (file Báo cáo lương)</b>${h.tm ? html`<div class="bnv-nho">gồm tiền mặt đã trả ${h.tm.ca} ca · ${vnd(h.tm.tien)}đ</div>` : ''}</td>
        <td>${h.ca}</td><td>${h1(h.gio)}</td><td>${vnd(h.luong)}</td><td>${so(h.phat)}</td><td>${so(h.cong)}</td><td>${so(h.tru)}</td><td>${quen(h.quen)}</td><td>${so(h.tc)}</td><td><b>${vnd(h.thuc)}</b></td>`
        : html`${nhanDong('HRM', 'file Báo cáo lương')}<td class="bln-giua" colspan="9">${o.coL ? 'không có trong file HRM' : 'chưa có file Báo cáo lương HRM'}</td>`}</tr>
      <tr data-ben="chenh">${nhanDong('Chênh', 'HRM − Web')}${chenh}</tr></tbody></table>`;
};

// ---- dải ngày của người: ✓ đã chốt khớp · trắng chưa chốt · cam / máy / đổi theo việc · "—" không có ca · viền đứt chưa tới ngày; "sửa" = HRM từng đổi sau chốt, nay đã về
const daiHtml = (dai) => html`<div class="bnv-dai" id="bnv-dai" aria-label="Các ngày trong tháng của người này">${dai.map((x) => {
  const [dau, ten] = O[x.o] || ['', ''], sua = x.sua && x.o === 'khop';
  return html`<button type="button" class="bnv-o ${O_LOP[x.o] || ''}${sua ? ' sua' : ''}" data-dai="${x.d}" data-o="${x.o}" title="${thuDm(x.d)}: ${ten}${x.sua ? ' · HRM từng đổi sau chốt' : ''}"><b>${x.d.slice(8)}</b><span>${sua ? 'sửa' : dau}</span></button>`; })}</div>`;
const chuThichHtml = () => html`<div class="bnv-chu" id="bnv-chuthich"><span><span class="c khop">✓</span>đã chốt, khớp</span><span><span class="c trang"></span>chưa chốt</span>
  <span><span class="c cam">cam</span>chưa chọn cách xử lý</span><span><span class="c tim">máy</span>việc máy</span><span><span class="c do">đổi</span>HRM đổi sau chốt, chưa xử lý</span>
  <span><span class="c sua">sửa</span>HRM từng đổi sau chốt, nay đã về như lúc chốt (xem lịch sử ở dòng ca)</span><span><span class="c khong">—</span>không có ca</span><span>· ô viền đứt = chưa tới ngày</span></div>`;

// ---- từng ca trong tháng
const caCs = (c) => `${c.ca ? `Ca ${c.ca}` : 'không theo ca'} · ${c.cs}`;
const tagCa = (c) => html`${(c.nhan || []).filter((n) => NHAN_CA[n]).map((n) => html` <span class="bln-tag ${NHAN_CA[n][1]}">${NHAN_CA[n][0]}</span>`)}${c.kieu === 'hrm'
  ? html` <span class="bln-tag hr">không có ca trên web</span>` : ''}${c.kieu === 'khoan' ? html` <span class="bln-tag hr">không theo ca</span>` : ''}`;
const gioO = (c) => { const g = c.gio, nghi = (c.nhan || []).includes('nghi'); return html`${g.w == null ? (nghi ? 'nghỉ' : '—') : h1(g.w)} / ${g.h == null ? '—' : h1(g.h)}`; };
const luongO = (v, nhan) => (v != null ? vnd(v) : html`<span class="${nhan.includes('tm') ? 'red' : 'mo'}">${nhan.includes('ft') ? 'lương tháng' : nhan.includes('tm') ? 'chưa ghi' : '—'}</span>`);
const tcO = (tc) => (!tc?.tien && tc?.hrmKhac == null ? '' : html`${tc.tien ? html`${vnd(tc.tien)}<div class="bnv-nho">${tc.nguon === 'hrm' ? 'HRM tự cộng' : 'phiếu cộng'}</div>` : ''}${tc.hrmKhac != null
  ? html`<div class="bnv-nho">HRM ghi ${vnd(tc.hrmKhac)}</div>` : ''}`);
const viecO = (c) => { const v = c.viec;
  if (v.mau === 'tim') return html`<span class="tim">☑ ${v.chu}</span>${c.chot ? '' : html`<div class="bnv-nho">sau khi Chốt ngày ${dm(c.d)}</div>`}`;
  return html`<span class="${MAU_VIEC[v.mau] || ''}">${v.mau === 'chon' ? `✓ ${v.chu}` : v.chu}</span>${v.mau === 'cam' ? html` <span class="bnv-nho">· chọn ở trang ngày</span>` : ''}`; };
const lsO = (c) => (!c.ls?.length ? '' : html`<div class="bnv-ls"><b>Lịch sử HRM ca này</b>${c.ls.map((l) => html`<div>${l.chu}</div>`)}
  <a href="#" data-den="${c.d}">xem Lịch sử sửa HRM ${dm(c.d)}</a></div>`);
const dongCa = (c) => html`<tr data-d="${c.d}" data-dong="${c.dong}" class="${c.viec.mau}${c.ls?.length ? ' co-ls' : ''}"><td class="t"><a href="#" data-den="${c.d}" title="Sang trang ngày ${dm(c.d)}">${thuDm(c.d)}</a> · ${caCs(c)}${tagCa(c)}${c.ghi
  ? html`<div class="bln-ghi${c.do ? ' do' : ''}">${c.ghi}</div>` : ''}</td>
  <td class="bnv-gio">${gioO(c)}</td><td>${luongO(c.luong, c.nhan || [])}</td><td>${c.hrm == null ? '—' : vnd(c.hrm)}</td><td>${tcO(c.tc)}</td><td>${chenhRong(c.chenh)}</td>
  <td class="chot${c.chot ? '' : ' chua'}">${c.chot ? 'đã chốt' : 'chưa chốt'}</td><td class="t">${viecO(c)}${lsO(c)}</td></tr>`;
const dongKh = (k) => { const dau = k.cong ? '+' : '−', lop = k.cong ? 'duong' : 'am';
  return html`<tr class="kh" data-kh="${k.id}"><td class="t">${thuDm(k.d)} · ${k.cs} · <b>khoản ${k.cong ? 'cộng' : 'trừ'} ngoài ca</b>${k.ly_do ? html`<div class="bln-ghi">${k.ly_do}</div>` : ''}</td><td></td>
    <td class="${lop}">${dau}${vnd(k.tien)}</td><td>${k.o?.tren ? html`<span class="${lop}">${dau}${vnd(k.tien)}</span>` : '—'}</td><td></td><td></td><td></td>
    <td class="t"><span class="${MAU_KH[k.o?.mau] || 'mo'}">${k.o?.chu || ''}</span></td></tr>`; };
const dongTong = (p) => { const t = p.thang, w = t.web, h = t.hrm, c = t.chenh;
  const nghi = p.ca.filter((x) => (x.nhan || []).includes('nghi')).length, lam = p.ca.filter((x) => x.kieu === 'lam' && !(x.nhan || []).includes('nghi')).length;
  const dem = [lam && `${lam} ca làm`, nghi && `${nghi} ca nghỉ`].filter(Boolean).join(', ');
  return html`<tr class="tg"><td class="t">Cộng tháng${dem ? ` · ${dem}` : ''}</td><td class="bnv-gio">${h1(w.gio)} / ${h ? h1(h.gio) : '—'}</td><td>${w.thuc == null ? html`<span class="mo">${c === 'lương tháng' ? 'lương tháng' : '?'}</span>` : vnd(w.thuc)}</td>
    <td>${h ? vnd(h.thuc) : '—'}</td><td>${w.tc ? vnd(w.tc) : ''}${h && h.tc !== w.tc ? html`<div class="bnv-nho">HRM ${vnd(h.tc)}</div>` : ''}</td><td>${c && typeof c === 'object' ? chenhRong(c.thuc) : ''}</td>
    <td class="chot">${p.chot.x} / ${p.chot.y}</td><td></td></tr>`; };
const caHtml = (p) => html`<table class="bln-t bnv-ca" id="bnv-ca"><colgroup>${[22, 9, 9, 10, 10, 8, 9, 23].map((x) => html`<col style="width:${x}%">`)}</colgroup>
  <thead><tr><th class="t">Ngày · ca · cơ sở</th><th class="t">Giờ web / HRM</th><th>Lương web</th><th>HRM thực nhận</th><th>Tiền ăn thông ca</th><th>Chênh</th><th class="t">Chốt</th><th class="t">Việc</th></tr></thead>
  <tbody>${p.ca.length ? p.ca.map(dongCa) : html`<tr><td class="bln-giua" colspan="8">Chưa có ca nào trong tháng.</td></tr>`}${p.khoan.length ? p.khoan.map(dongKh)
    : html`<tr class="bnv-khtrong"><td class="t" colspan="8">Khoản cộng / trừ ngoài ca (hoa hồng, phạt kiểm kê…): chưa có · nhập ở thẻ Cuối tháng, bước 6</td></tr>`}${dongTong(p)}</tbody></table>`;

// ---- khung một người (p = motNguoi). o = { coL: đã có file Báo cáo lương HRM, n: số người trong tháng, ml: 'MM/YYYY' }
export function nguoiHtml(p, o = {}) {
  if (!p) return html`<div class="bnv-the"><div class="st-meta" id="bnv-trong">${o.n ? 'Chọn một người ở ô trên.' : `Tháng ${o.ml || ''} chưa có ai trong bảng ca.`}</div></div>`;
  const th = o.ml ? Number(String(o.ml).slice(0, 2)) : null, toi = p.dai.filter((x) => x.o !== 'sau'), tu = p.dai[0]?.d, den = toi[toi.length - 1]?.d;
  const phu = [th && `tháng ${th}`, tu && den ? `từ ${dm(tu)} đến ${dm(den)}` : '', ...p.nhan.filter((n) => NHAN[n]).map((n) => NHAN[n])].filter(Boolean).join(' · ');
  const nCa = new Set(p.ca.map((c) => c.d)).size;
  return html`<div id="bnv-nguoi" data-g="${p.g}">
    <div class="bnv-the"><div class="bnv-dau"><div id="bnv-ten"><strong>${tenNguoi(p)}</strong>${phu ? html` <span class="phu">· ${phu}</span>` : ''}</div>
      <div id="bnv-chot">Ngày đã chốt <b>${p.chot.x} / ${p.chot.y}</b>${p.chot.con.length ? html` <span class="mo">(còn ${conChu(p.chot.con)})</span>` : ''}</div></div>
    ${viecHtml(p.viec)}
    <div class="bln-cuon bnv-bang">${thangHtml(p.thang, o)}</div>
    <div class="bnv-ghi">Thực nhận = Lương + Cộng − Trừ − Phạt, không tính tiền ăn thông ca (như trang ngày).${p.thang.hrm?.quen?.n ? ' Quên chấm công = số lần HRM phạt thiếu check in / check out (đã gồm trong cột Phạt).' : ''}</div></div>
    <div class="bnv-the"><div class="bnv-hang"><h3>Cả tháng ${th || ''} của ${tenNguoi(p)}</h3><span class="goi">bấm một ngày để xuống dòng ca của ngày đó</span></div>${daiHtml(p.dai)}${chuThichHtml()}</div>
    <div class="bnv-hang"><h3>Từng ca trong tháng${nCa ? ` · ${nCa} ngày có ca` : ''}</h3><span class="goi">bấm ngày để sang trang ngày đó</span></div>
    <div class="bln-cuon bnv-bang">${caHtml(p)}</div>
    <div class="bnv-ghi">Lương web / HRM thực nhận / Chênh = lương theo giờ + cộng − trừ − phạt, không tính tiền ăn thông ca (như trang ngày). Dòng ghi chú dưới ngày: lý do nghỉ, ai làm thay;
      chữ đỏ khi bị phạt bỏ ca hoặc trừ x2 lương. Khoản cộng / trừ ngoài ca (thêm ở thẻ Cuối tháng) ghi riêng ở cuối bảng; dòng Cộng tháng gồm cả khoản. Thẻ này chỉ xem: chọn cách xử lý và Chốt ngày làm ở trang ngày.</div></div>`;
}

// ---- cả thẻ: ô chọn người + khung người
export const nvHtml = ({ list = [], p = null, coL = false, ml = '' } = {}) => html`<div id="bnv">${chonHtml(list, p)}<div id="bnv-nguoiw">${nguoiHtml(p, { coL, n: list.length, ml })}</div></div>`;
