// Chốt tháng › Đối soát lương HRM — trang NGÀY (chốt lương theo ngày, phần việc 4; anh Tiến chốt 18/12/2026 — bản thiết kế mục 7).
// Vẽ: dòng Việc hôm nay, dải ngày (6 trạng thái ⚪ 🟠 🔵 🔒 ✅ 🔴), thanh ngày, 3 khối ca × đủ 4 cơ sở (bảng 8 cột; ô Xử lý: nút chọn · ô tích tím việc máy ·
// "✓ cách đã chọn" + Hoàn tác), chi tiết Mục · Web · HRM khi bấm dòng, dòng Cộng cả ngày, thanh Chốt ngày ở cuối trang ngày; gói lệnh Chốt ngày.
// Phép tính ở bln_ngay_tinh.js (hàm thuần — KHÔNG tính lại luật lương, vùng khoá 2); tệp này chỉ vẽ. Trang gọi: pages/bang_luong_ngay.js.
// Ngày đã chốt (phần việc 8 — mục 8): thanh Kiểm tra · Việc máy lỗi (Thử lại) · khối đỏ "HRM đổi sau chốt" (Cho máy sửa lại theo số đã chốt · Anh tự sửa trên HRM ·
// Mở lại ngày; dòng đã về: xanh "Đã về như lúc chốt" kèm lịch sử) · Lịch sử sửa HRM (cũ → mới, không nút) · ô Xử lý: nhãn sau chốt + "Lịch sử HRM ca này".
import { LUONG_LECH } from './bang_luong_ngay_tinh.js?v=2026.12.18.10';
import { chuThieu, congNgay, dongKhoa, ghiChu, nhomNgay, sauTinh, soHrm, soWeb, tienDong, tienTc, trangNgay } from './bln_ngay_tinh.js?v=2026.12.18.10';
import { chuDoi, lsDong, tenViec, tienHrm } from './bln_sau_tinh.js?v=2026.12.18.10';
import { ttSo } from './bln_may.js?v=2026.12.18.10';
import { ctHrm } from './hrm_ct.js?v=2026.12.18.10';
import { html } from './ui.js?v=2026.12.18.10';

const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN');
const h2 = (n) => (Number(n) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const so0 = (n) => (Number(n) ? vnd(n) : '');   // số 0 ẩn (dòng khớp mỏng)
const dm = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;
const luc = (t) => { const m = /^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)/.exec(String(t || '')); return m ? `${m[4]}:${m[5]} ${m[3]}/${m[2]}` : String(t || ''); };
const c7 = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const THU = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
export const tenNgay = (d) => `${THU[new Date(`${d}T00:00:00Z`).getUTCDay()]} ${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

// dấu + tên trạng thái ngày (bản thiết kế mục 4)
export const TRANG = { cho_duyet: ['⚪', 'Chờ duyệt'], can_xu_ly: ['🟠', 'Cần xử lý'], san_sang: ['🔵', 'Sẵn sàng chốt'], da_chot: ['🔒', 'Đã chốt'], khop: ['✅', 'Khớp'], doi: ['🔴', 'HRM đổi sau chốt'] };
const TEN_KHOI = { 'Sáng': 'Ca Sáng', 'Chiều': 'Ca Chiều', 'Tối': 'Ca Tối', LLB: 'Lela Box', khoan: 'Khoản cộng / trừ không theo ca' };
const NHAN = { nghi: ['nghỉ', 'ng'], ho: ['làm hộ', 'ho'], x2: ['x2', 'x2'], tc: ['thông ca', 'ho'], tm: ['trả ngoài', 'tm'], ft: ['lương tháng', 'ft'], xem: ['chấm trên HRM', 'ft'],
  tv: ['thử việc · không lương', 'hr'], nv: ['nghỉ việc · không lương', 'hr'], kdb: ['kế toán · không tính định biên, không báo lệch', 'hr'] };

export const NGAY_CSS = `
#bln .bln-viec{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:4px 0 8px;font-size:14px}
#bln .bln-dai{display:flex;flex-wrap:wrap;gap:5px}
#bln .bln-o{font:inherit;min-width:44px;flex:0 0 auto;border-radius:8px;padding:4px 2px;text-align:center;font-size:12px;border:1px solid #e3dccf;background:#f4f1ec;color:#8a7f74;cursor:pointer}
#bln .bln-o b{display:block;font-size:13px}
#bln .bln-o.can_xu_ly{background:#fff1e0;border-color:#f0b46a;color:#8a4b00}#bln .bln-o.san_sang{background:#e8f0fb;border-color:#9fbbe0;color:#1f4f82}
#bln .bln-o.da_chot{background:#eef2f7;border-color:#b9c6d6;color:#3d4f66}#bln .bln-o.khop{background:#e9f6ec;border-color:#a9d8b4;color:#22663a}
#bln .bln-o.doi{background:#fdeceb;border-color:#f1b3ad;color:#a02a1f}#bln .bln-o.cur{outline:2px solid #6b4f3a;outline-offset:1px}
#bln .bln-thanh{border-radius:10px;padding:10px 12px;margin:0 0 8px;background:#f4f1ec;display:flex;flex-direction:column;gap:4px}
#bln .bln-thanh.can_xu_ly{background:#fff4e6}#bln .bln-thanh.san_sang{background:#eaf1fb}#bln .bln-thanh.da_chot{background:#eef2f7}#bln .bln-thanh.khop{background:#e9f6ec}#bln .bln-thanh.doi{background:#fdeceb}
#bln .bln-nav{display:inline-flex;gap:6px;margin-left:10px;vertical-align:middle}
#bln .bln-loc{display:flex;gap:6px;margin:6px 0}#bln .bln-loc button{font:inherit;font-size:13px;padding:5px 12px;border-radius:999px;border:1px solid #d9cfc2;background:#fff;cursor:pointer}
#bln .bln-loc button.on{background:#6b4f3a;border-color:#6b4f3a;color:#fff}
#bln section.bln-ca{margin:14px 0 4px}
#bln .bln-ca-dau{font-size:16px;padding:7px 12px;background:#6b4f3a;color:#fff;border-radius:8px 8px 0 0;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:baseline}
#bln .bln-ca-dau span{font-size:13px}
#bln table.bln-t8{border-collapse:collapse;table-layout:fixed;width:100%;min-width:980px;font-size:12.5px}
#bln .bln-t8 th,#bln .bln-t8 td{border-bottom:1px solid #eee5da;padding:6px 5px;text-align:right;vertical-align:top}
#bln .bln-t8 th{background:#faf6f0;font-weight:600;color:#5a4d43;font-size:12px}#bln .bln-t8 .t{text-align:left}
#bln .bln-t8 td.bln-csn{background:#f7f1e8;border-right:1px solid #eee5da;white-space:normal}#bln .bln-t8 td.bln-csn b{font-size:15px;color:#3d3029}
#bln .bln-csx{font-size:11.5px;color:#6b5d52;line-height:1.35;margin-top:2px}
#bln .bln-t8 tr.bln-dong{cursor:pointer}#bln .bln-t8 tr.bln-dong.khop td,#bln .bln-t8 tr.bln-dong.c td{padding-top:3px;padding-bottom:3px}
#bln .bln-t8 tr.bln-dong.b td:not(.bln-csn){background:#fff7ec}#bln .bln-t8 tr.bln-dong.a td:not(.bln-csn){background:#f6f3ff}
#bln .bln-t8 tr.bln-dong.mo td:not(.bln-csn){border-bottom:0}
#bln .bln-t8 td.bln-ten{white-space:normal;overflow-wrap:anywhere}#bln .bln-nm{font-weight:600}
#bln .bln-ghi{font-size:11.5px;color:#7a6e64;line-height:1.35}#bln .bln-ghi.do{color:#b3261e;font-weight:600}
#bln .bln-t8 td.bln-xl{white-space:normal;text-align:left}
#bln .bln-xl .bln-can,#bln .bln-xl .bln-da{margin:1px 0}#bln .bln-xl .bln-nut{margin:2px 4px 2px 0}
#bln .bln-tich{display:flex;gap:5px;align-items:flex-start;color:#5b3fa8;font-weight:600;cursor:pointer;margin:2px 0}
#bln .bln-tich input{accent-color:#6d4bc2;margin-top:2px}#bln .bln-so{display:block;font-size:11.5px;margin-left:22px;color:#5c5148}
#bln .bln-so.chua{color:#b3261e}#bln .bln-so.cho{color:#8a5a00}#bln .bln-so.ok{color:#137333}#bln .bln-so.xanh{color:#1f4f82}
#bln .cam{color:#a3540b;font-weight:600}#bln .ok{color:#137333;font-weight:600}#bln .am{color:#b3261e}#bln .duong{color:#1f4f82}#bln .do{color:#b3261e}
#bln .bln-t8 tr.bln-ctr td{background:#fbf8f3;text-align:left;white-space:normal}
#bln .bln-ct table{border-collapse:collapse;font-size:12.5px;min-width:520px}#bln .bln-ct th,#bln .bln-ct td{border-bottom:1px solid #eee5da;padding:3px 8px;text-align:left;vertical-align:top}
#bln .bln-ct th{background:#efe7dc;font-size:12px}#bln .bln-ct td.h,#bln .bln-ct th.h{background:#f1f5fa}
#bln .bln-ct .bln-ctl{margin-top:6px;display:flex;flex-direction:column;gap:3px;font-size:12px}
#bln .bln-t8 tr.bln-trong td,#bln .bln-t8 tr.bln-gap td{color:#8a7f74}
#bln .bln-cong{border-radius:10px;padding:10px 12px;margin:14px 0 8px;background:#4a5a4a;color:#fff}#bln .bln-cong .mo{color:#d9e3d9}
#bln .bln-cong .am{color:#ffd0c9}#bln .bln-cong .duong{color:#cfe3ff}#bln .bln-cong .cam{color:#ffe3a3}
#bln .bln-cong-cs{display:flex;flex-direction:column;gap:2px;margin-top:6px;font-size:13px}
#bln .bln-chot-thanh{border:1px solid #d9cfc2;border-radius:10px;padding:12px;margin:10px 0;background:#fff;display:flex;flex-direction:column;gap:8px;align-items:flex-start}
#bln .bln-sauchot{display:flex;flex-direction:column;gap:8px;margin:0 0 8px}
#bln .bln-kiem-w{display:flex;gap:8px;align-items:center;flex-wrap:wrap;border:1px solid #d9cfc2;border-radius:10px;padding:8px 12px;background:#fff;font-size:13px}
#bln .bln-kiem-w .st{flex:1 1 240px;min-width:0;overflow-wrap:anywhere}
#bln .bln-khoi{border:1px solid #e3dccf;border-radius:10px;padding:8px 12px;background:#fff}#bln .bln-khoi.do{border-color:#f1b3ad;background:#fdf3f2}
#bln .bln-khoi>h3{margin:0 0 4px;font-size:15px}#bln .bln-khoi.do>h3{color:#a02a1f}
#bln .bln-sau-dong{border-top:1px solid #eee5da;padding:7px 0;display:flex;flex-direction:column;gap:3px;font-size:13px;overflow-wrap:anywhere}
#bln .bln-sau-dong .tt{font-weight:600}#bln .bln-sau-dong.doi .tt,#bln .bln-sau-dong.do .tt{color:#b3261e}
#bln .bln-sau-dong.dang_sua .tt,#bln .bln-sau-dong.cho_anh .tt{color:#1f4f82}#bln .bln-sau-dong.ve .tt{color:#137333}
#bln .bln-sau-ls,#bln .bln-lsd{font-size:12px;color:#5c5148;line-height:1.4;overflow-wrap:anywhere}
#bln .bln-sau-nut{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:2px}
#bln .bln-ls{border:1px solid #e3dccf;border-radius:10px;padding:8px 12px;background:#fff}#bln .bln-ls summary{cursor:pointer}
#bln .bln-ls ol{margin:6px 0 0;padding-left:22px;display:flex;flex-direction:column;gap:3px;font-size:12.5px;overflow-wrap:anywhere}
@media (max-width:600px){#bln .bln-dai{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px}#bln .bln-nav{display:flex;margin:6px 0 0}}
`;

// ---- trạng thái mọi ngày của tháng (dải ngày). muc(d) = mục ngày của máy chủ (app_bln_thang); rowsOf(d) = dòng bangLuongNgay; ctxOf(d) = ngữ cảnh bln_ngay_tinh
export const cacTrang = ({ ds, homNay, muc, rowsOf, ctxOf }) => ds.map((d) => {
  const tt = muc(d) || {}; return { d, ...trangNgay({ d, homNay, tt, fileMoi: !!tt.file_moi, rows: rowsOf(d), ctx: ctxOf(d) }) }; });

// ngày mở khi vào trang: ngày cũ nhất theo thứ tự ưu tiên cần xử lý → HRM đổi sau chốt → sẵn sàng chốt → máy đang sửa; không có thì hôm qua
export function ngayMo(T, homNay, ds) {
  for (const k of ['can_xu_ly', 'doi', 'san_sang', 'da_chot']) { const t = T.find((x) => x.trang === k); if (t) return t.d; }
  const hq = c7(homNay, -1); return ds.includes(hq) ? hq : ds.filter((d) => d < homNay).pop() || ds[0];
}

export function viecNayHtml(T, { coChot = true } = {}) {
  const n = (k) => T.filter((t) => t.trang === k).length, cx = n('can_xu_ly'), doi = n('doi'), ss = n('san_sang'), dang = n('da_chot');
  const ds = [cx && `${cx} ngày cần xử lý`, doi && `${doi} ngày HRM đổi sau chốt`, ss && `${ss} ngày sẵn sàng chốt`, dang && `${dang} ngày máy đang sửa`].filter(Boolean);
  return html`<div id="bln-viec-nay" class="bln-viec"><span><strong>Việc hôm nay:</strong> ${ds.length ? ds.join(' · ') : 'không còn việc'}</span>${ss && coChot
    ? html`<button type="button" class="btn sm" id="bln-chot-het">Chốt mọi ngày sẵn sàng (${ss})</button>` : ''}</div>`;
}

export const daiHtml = (T, cur) => html`<div class="bln-dai" role="tablist" aria-label="Các ngày trong tháng">${T.map((t) => {
  const [dau] = TRANG[t.trang] || [''], so = t.trang === 'can_xu_ly' ? t.n.chon : t.trang === 'doi' ? t.n.do : t.trang === 'da_chot' ? t.n.dang : 0;
  return html`<button type="button" class="bln-o ${t.trang}${t.d === cur ? ' cur' : ''}" data-d="${t.d}" data-trang="${t.trang}" title="${dm(t.d)}: ${t.vi}"><b>${t.d.slice(8)}</b>${dau}${so ? ` ${so}` : ''}</button>`; })}</div>`;

// ---- mỗi dòng một khoá (như soChot: dongKhoa, trùng thì thêm #2, #3… theo thứ tự nhomNgay)
const dongCua = (N) => { const m = new Map(), dem = new Map();
  for (const b of N) for (const c of b.cs) for (const r of c.rows) { const g = dongKhoa(r), n = (dem.get(g) || 0) + 1; dem.set(g, n); m.set(r, n > 1 ? `${g}#${n}` : g); }
  return m; };
const laCan = (x) => x.nhom === 'a' || x.nhom === 'b';   // dòng cam + dòng tím

const chenhHtml = (c) => (c == null || !Number(c) ? '' : html`<span class="${Math.abs(c) < LUONG_LECH ? 'mo' : c < 0 ? 'am' : 'duong'}">${c > 0 ? '+' : '−'}${vnd(Math.abs(c))}</span>`);
const tienWeb = (v, r) => (v != null ? so0(v) : html`<span class="${r.nhan?.includes('tm') ? 'red' : 'mo'}">${r.nhan?.includes('ft') ? 'lương tháng' : r.nhan?.includes('tm') ? 'chưa ghi' : '—'}</span>`);
const tcHtml = (tc) => (!tc.tien && tc.hrmKhac == null ? '' : html`${tc.tien ? `${vnd(tc.tien)} · ${tc.nguon === 'hrm' ? 'HRM tự cộng' : 'phiếu cộng'}` : ''}${tc.hrmKhac != null ? html`<div class="do">HRM ghi ${vnd(tc.hrmKhac)}</div>` : ''}`);
const nhanHtml = (r) => html`${r.maWeb ? html` <span class="bln-tag hr" data-maweb="${r.maWeb}">mã web ${r.maWeb}</span>` : ''}${(r.nhan || []).filter((n) => NHAN[n]).map((n) => html` <span class="bln-tag ${NHAN[n][1]}">${NHAN[n][0]}</span>`)}${r.kieu === 'hrm'
  ? html` <span class="bln-tag hr">không có ca trên web</span>` : ''}${r.kieu === 'khoan' ? html` <span class="bln-tag hr">không theo ca</span>` : ''}`;

// nút dẫn sang việc khác (data-link): 'bu' = Bù vào web / Bỏ bù — thêm data-bu / data-bobu để dùng hàm Bù sẵn có của trang (hỏi lại rồi gọi app_bc_hrm_bu)
const nutChon = (b) => html`<button type="button" class="bln-nut${b.cach === 'tu_sua' ? ' ch' : ''}" data-chon="${b.k}"${b.link ? html` data-link="${b.link}"` : ''}${b.link === 'bu' ? html` data-bu="${b.k}"` : ''}>${b.chu}</button>`;
const nutHoan = (b) => html`<button type="button" class="bln-nut ht" data-hoan="${b.k}"${b.link ? html` data-link="${b.link}"` : ''}${b.link === 'bu' ? html` data-bobu="${b.k}"` : ''}>Hoàn tác</button>`;
// ô tích một việc máy (đã chốt: khoá, kèm chữ trạng thái trong sổ máy của ngày)
const tichHtml = (t, o) => { const s = o.so ? t.ks.map((k) => o.so.get(String(k))).find(Boolean) : null, st = s ? ttSo({ ...s, d: s.ngay }) : null;
  return html`<label class="bln-tich"><input type="checkbox" data-tich="${t.k}" data-ks="${t.ks.join(',')}" ${t.bat ? 'checked' : ''} ${o.khoa ? 'disabled' : ''}> ${t.chu}</label>${st ? html`<span class="bln-so ${st[0]}">${st[1]}</span>` : ''}`; };
const xlHtml = (x, o) => {
  if (x.nhom === 'khop') return html`<span class="${x.ly === '✓ Khớp' ? 'ok' : 'mo'}">${x.ly}</span>`;
  if (x.nhom === 'c') return html`<span class="mo">${x.ly}</span>`;
  const da = []; for (const c of x.cho) if (c.xong && !da.some((b) => b.k === c.xong.k && b.chu === c.xong.chu)) da.push(c.xong);
  return html`${da.map((b) => html`<div class="bln-da"><span class="ok">✓ ${b.chu}</span>${o.khoa ? '' : html` ${nutHoan(b)}`}</div>`)}${x.con
    ? html`<div class="bln-can"><span class="cam">${x.ly}</span> ${o.khoa ? '' : x.nut.map(nutChon)}</div>` : ''}${x.tich.map((t) => tichHtml(t, o))}`;
};

// ---- chi tiết khi bấm vào dòng: Mục · Web · HRM, rồi nhãn, phiếu web (+ phiếu nhập tay), phiếu HRM, chi tiết nguồn HRM
const ctHtml = (r, x, o) => {
  const w = r.web, h = r.hrm && !r.hrm.khongCa ? r.hrm : null, tm = r.tienMat, W = soWeb(r), H = soHrm(r), t = tienDong(r), tc = tienTc(r, o.rows), lam = r.kieu === 'lam';
  const vr = (a, b) => (a || b ? `${a || '?'} – ${b || '?'}` : '—'), it = (cot) => (r.items || []).filter((i) => i.cot === cot && i.loai !== 'tc');
  const lyDo = (ds) => ds.map((i) => `${vnd(i.tien)}${i.sub ? ` (${i.sub})` : i.lyDo ? ` (${i.lyDo})` : ''}`).join(' · ');
  const phH = (tru) => (r.hrm?.phieuDs || []).filter((p) => !!p.tru === tru && !/thông ca/.test(p.khop || '')).map((p) => `${vnd(p.tien)}${p.ten ? ` (${p.ten})` : ''}`).join(' · ');
  const phatH = h ? [h.qi > 0 && `thiếu check in ${vnd(h.qi)}`, h.qo > 0 && `thiếu check out ${vnd(h.qo)}`, H.tu > 0 && `HRM tự phạt ca ${vnd(H.tu)}`].filter(Boolean).join(' · ') : '';   // phần còn lại: đi muộn / về sớm
  const thieu = r.hrm ? chuThieu(r.hrm, lam) : '', may = x.tich.filter((z) => z.bat).map((z) => z.chu).join(' · ');
  const hang = [
    ['Cơ sở · ca', w ? `${r.cs} · ${r.ca || 'không theo ca'}` : '—', h ? `${h.cs || ''} · ${h.ten || ''}` : tm ? 'trả tiền mặt (ngoài HRM)' : '—'],
    ['Vào – Ra', w ? vr(w.in, w.out) : '—', h ? `${vr(h.vao, h.ra)}${thieu ? ` · ${thieu}` : ''}` : tm ? vr(tm.vao, tm.ra) : thieu || '—'],
    ['Giờ tính lương', lam ? h2(W.gio) : '—', h ? h2(H.gio) : tm ? h2(tm.gio) : '—'],
    ['Lương theo giờ', W.luong != null ? vnd(W.luong) : '—', h && H.luong != null ? vnd(H.luong) : tm?.luong != null ? vnd(tm.luong) : '—'],
    ['Cộng', W.cong ? `${vnd(W.cong)}${lyDo(it('cong')) ? ` — ${lyDo(it('cong'))}` : ''}` : '', H.cong ? `${vnd(H.cong)}${phH(false) ? ` — ${phH(false)}` : ''}` : ''],
    ['Trừ', W.tru ? `${vnd(W.tru)}${lyDo(it('tru')) ? ` — ${lyDo(it('tru'))}` : ''}` : '', H.tru ? `${vnd(H.tru)}${phH(true) ? ` — ${phH(true)}` : ''}` : ''],
    ['Phạt', W.phat ? `${vnd(W.phat)}${lyDo(it('phat')) ? ` — ${lyDo(it('phat'))}` : ''}` : '', H.phat ? `${vnd(H.phat)}${phatH ? ` — ${phatH}` : ''}` : ''],
    ['Tiền ăn thông ca', W.tc ? vnd(W.tc) : tc.nguon === 'hrm' && tc.tien ? `${vnd(tc.tien)} (HRM tự cộng)` : '', H.tc ? `${vnd(H.tc)} (phụ cấp ca)` : ''],
    ['Thực nhận (không gồm tiền ăn thông ca)', t.web != null ? vnd(t.web) : '—', `${t.hrm != null ? vnd(t.hrm) : '—'}${may ? ` · máy sẽ: ${may}` : ''}`]];
  const tay = (r.items || []).filter((i) => i.tay);
  return html`<table><tr><th>Mục</th><th>Web</th><th class="h">HRM</th></tr>${hang.map(([m, a, b]) => html`<tr><td>${m}</td><td>${a}</td><td class="h">${b}</td></tr>`)}</table>
    <div class="bln-ctl">${nhanHtml(r) && (r.nhan?.length || r.maWeb || r.kieu !== 'lam') ? html`<div>Nhãn:${nhanHtml(r)}</div>` : ''}
      ${tay.map((i) => { const id = String(i.k).replace(/^kt:/, ''), cg = i.cot === 'cong';
        return html`<div data-ktdong="${id}">Phiếu ${cg ? 'cộng' : 'trừ'} web nhập tay <strong>${vnd(i.tien)}đ</strong>${i.lyDo ? ` · ${i.lyDo}` : ''} · ${i.trang === 'co' ? html`<span class="grn">✓ HRM đã có phiếu</span>` : html`<span class="vang">HRM chưa có phiếu</span>`}${o.khoaT ? ''
          : html` ${i.trang === 'co' ? '' : html`<button type="button" class="bln-nut ht" data-ktsua="${id}">Sửa</button>`}<button type="button" class="bln-nut" data-ktxoa="${id}">Xoá</button>`}</div>`; })}
      ${(r.hrm?.phieuDs || []).map((p) => html`<div data-phieu="${r.code}">Phiếu ${p.tru ? 'trừ' : 'cộng'} HRM <strong>${vnd(p.tien)}đ</strong>${p.ten ? ` · "${p.ten}"` : ''}${p.ghi ? ` · ghi chú trên HRM: ${p.ghi}` : ''} · ${p.khop
        ? html`<span class="grn">✓ ${p.khop}</span>` : html`<span class="mo">web không có khoản tương ứng</span>`}</div>`)}
      ${r.e && r.cs && !o.khoaT ? html`<div><button type="button" class="bln-them" data-ktthem="${r.e}" data-ktd="${r.d}" data-ktcs="${r.cs}" title="Thêm phiếu cộng / trừ nhập tay của web cho người này">+ phiếu</button></div>` : ''}
      ${r.hrm?.ct ? html`<div>${ctHrm(r.hrm)}</div>` : ''}</div>`;
};

// ---- một cơ sở trong một khối ca: dòng người (ô Cơ sở gộp dọc), cơ sở trống "không có ai", cơ sở khớp hết gập còn một dòng (bấm Mở)
const csNho = (c, o) => { const x = c.db, web = new Set(c.rows.filter((r) => r.kieu === 'lam').map((r) => Number(r.e) || r.code)).size;
  if (!x) return web ? html`<div class="bln-csx">web ${web} người</div>` : '';
  const ng = `HRM ${x.hrm} người${x.tm ? ` + ${x.tm} trả ngoài` : ''}${x.tv ? ` + ${x.tv} thử việc` : ''}${x.nv ? ` + ${x.nv} nghỉ việc` : ''}${x.ch ? ` + ${x.ch} chờ file` : ''} (web ${web})`;
  const dbT = x.need == null ? '' : x.st === 'du' ? `đủ định biên ${x.need}` : x.st === 'thieu' ? `thiếu ${-x.diff} / định biên ${x.need}` : `thừa ${x.diff} / định biên ${x.need}`;
  return html`<div class="bln-csx">${ng}${dbT ? html` · <span class="${x.st === 'du' || x.ok ? '' : 'cam'}">${dbT}</span>` : ''}${x.xl ? (x.ok
    ? html` <span class="ok">${x.xl.chon?.chu || ''}</span>${o.khoa ? '' : html` ${nutHoan({ k: x.k })}`}` : o.khoa ? '' : html` ${x.xl.nut.map(nutChon)}`) : ''}</div>`; };
const csHtml = (b, c0, o) => {
  const c = c0.gap && o.sau && c0.rows.some((r) => o.sau.by.has(o.dong.get(r))) ? { ...c0, gap: false } : c0;   // cơ sở có dòng HRM đổi sau chốt: không gập "khớp hết"
  const can = o.loc === 'can', key = `${b.ca}|${c.cs}`, dbCan = !!(c.db?.xl && !c.db.ok);
  const idx = c.rows.map((_, i) => i).filter((i) => !can || laCan(c.xl[i]));
  if (can && !idx.length && !dbCan) return '';
  const csO = (n) => html`<td class="t bln-csn" rowspan="${n}"><b>${c.cs}</b>${csNho(c, o)}${!can && c.gap && o.moCs.has(key) ? html` <button type="button" class="bln-nut ht" data-gapcs="${key}">Gập</button>` : ''}</td>`;
  if (c.trong) return html`<tr class="bln-trong" data-cs="${c.cs}">${csO(1)}<td class="t ${c.db?.st === 'thieu' && !c.db.ok ? 'red' : ''}" colspan="7">không có ai</td></tr>`;
  if (!can && c.gap && !o.moCs.has(key)) return html`<tr class="bln-gap" data-cs="${c.cs}">${csO(1)}<td class="t" colspan="7">${c.rows.length} người · khớp hết <button type="button" class="bln-nut ht" data-mocs="${key}">Mở</button></td></tr>`;
  if (!idx.length) return html`<tr class="bln-trong" data-cs="${c.cs}">${csO(1)}<td class="t" colspan="7">không có dòng cần xử lý</td></tr>`;
  const n = idx.length + idx.filter((i) => o.moDong === o.dong.get(c.rows[i])).length;
  return html`${idx.map((i, j) => dongHtml(c.rows[i], c.xl[i], o, j ? '' : csO(n)))}`;
};
const dongHtml = (r, x, o, csO) => {
  const k = o.dong.get(r), mo = o.moDong === k, t = tienDong(r), gc = ghiChu(r), w = r.web, h = r.hrm && !r.hrm.khongCa ? r.hrm : null;
  const gio = r.kieu === 'lam' ? `${h2(w?.gio)} / ${h ? h2(h.gio) : r.tienMat ? h2(r.tienMat.gio) : '—'}` : r.kieu === 'hrm' ? `— / ${h ? h2(h.gio) : '—'}` : '';
  return html`<tr class="bln-dong ${x.nhom}${mo ? ' mo' : ''}" data-dong="${k}" data-nv="${r.code}" data-nhom="${x.nhom}" data-cs="${r.cs}">${csO}<td class="t bln-ten"><span class="bln-nm">${r.code} – ${r.name}</span>${nhanHtml(r)}${gc.chu
    ? html`<div class="bln-ghi${gc.do ? ' do' : ''}">${gc.chu}</div>` : ''}</td><td>${gio}</td><td>${tienWeb(t.web, r)}</td><td>${t.hrm == null ? html`<span class="mo">—</span>` : so0(t.hrm)}</td>
    <td class="bln-tc">${tcHtml(tienTc(r, o.rows))}</td><td>${chenhHtml(t.chenh)}</td><td class="bln-xl">${xlHtml(x, o)}${sauXl(k, o)}</td></tr>${mo
    ? html`<tr class="bln-ctr" data-cs="${r.cs}"><td colspan="7"><div class="bln-ct">${ctHtml(r, x, o)}</div></td></tr>` : ''}`;
};
// ---- ngày đã chốt (phần việc 8 — bản thiết kế mục 8)
const LS_TEN = { chot: 'Chốt ngày', chot_lai: 'Chốt lại', chon: 'Đã chọn', bo_tich: 'Bỏ tích', may: 'Máy', kiem: 'Kiểm tra', doi: '🔴 HRM đổi', khop_lai: '✓ Khớp lại', so: 'HRM đổi số',
  mo: 'Mở lại ngày', thong_bao: 'Thông báo', tu_sua: 'Anh tự sửa trên HRM', sua_lai: 'Cho máy sửa lại', so_bu: 'Số lúc chốt' };
const LS_SO = ['doi', 'khop_lai', 'so'];   // dòng lịch sử mang số HRM của một dòng
const NHAN_SAU = { doi: '🔴 HRM đổi sau chốt', dang_sua: '🔒 Máy đang sửa lại', cho_anh: '🔒 Chờ anh sửa trên HRM', khop: '✓ Đã về như lúc chốt' };
const XL_SAU = { doi: ['do', '🔴 HRM đổi sau chốt'], dang_sua: ['duong', '🔒 Máy đang sửa lại'], cho_anh: ['duong', '🔒 Chờ anh sửa trên HRM'], khop: ['ok', '✓ Khớp lại'] };
// tên một dòng (người · ca · cơ sở) theo khoá dòng: dòng đang có trên bảng; không có thì tách từ khoá (người|mã|cơ sở|ca|kiểu), mã lấy ở số lúc chốt
const tenDong = (dong, R, s = null) => { const g = String(dong || ''), r = R.get(g);
  if (r) return `${r.code} – ${r.name} · ${r.ca || 'không theo ca'} ${r.cs}`;
  if (g.startsWith('db|')) { const [, ca, cs] = g.split('|'); return `định biên ${ca} ${cs}`; }
  const [e, ma, cs, ca] = g.split('#')[0].split('|'); return `${s?.ma || ma || e || '?'} · ${ca && ca !== '-' ? ca : 'không theo ca'} ${cs || ''}`.trim(); };
const chuoi = (ds) => ds.map((y) => y.chu).join(' → ');
// ô Xử lý của dòng ở ngày đã chốt: nhãn sau chốt (đỏ / đang sửa / chờ anh / khớp lại · ngày) + "Lịch sử HRM ca này" (dòng có số HRM khác số lúc chốt)
const sauXl = (k, o) => { if (!o.sau) return '';
  const x = o.sau.by.get(k), lsd = lsDong(o.sau.ls, k, o.sau.so), kl = x?.ve ? [...o.sau.ls].reverse().find((l) => l.dong === k && l.loai === 'khop_lai') : null, n = XL_SAU[x?.trang];
  return html`${x && n ? html`<div class="${n[0]}">${n[1]}${kl ? ` · ${dm(kl.luc)}` : ''}</div>` : ''}${lsd.length ? html`<div><button type="button" class="bln-nut ht" data-lsdong="${k}">Lịch sử HRM ca này</button></div>${o.moLs.has(k)
    ? html`<div class="bln-lsd">${chuoi(lsd)}</div>` : ''}` : ''}`; };
// thanh Kiểm tra (Chủ + Quản lý tổng): máy còn việc → nút mờ "Máy đang làm k/N việc"; đã gửi yêu cầu → "Đã gửi — …"
const kiemHtml = (tt, o) => { if (o.khoaThang) return '';
  const m = tt.may || {}, tong = Number(m.tong) || 0, cho = Number(m.cho) || 0, xong = Number(m.xong) || 0, loi = Number(m.loi) || 0;
  const may = cho > 0 ? `Máy đang làm ${tong - cho}/${tong} việc` : tong ? `Máy đã làm xong ${xong}/${tong} việc${loi ? ` · ${loi} việc lỗi` : ''}` : 'Không có việc máy';
  return html`<div class="bln-kiem-w" id="bln-kiem-w"><span class="st"><strong>${may}</strong>${tt.kiem_luc ? ` · Kiểm tra gần nhất: file HRM ${luc(tt.kiem_luc)}` : ''}${tt.kiem_yc
    ? html` · <span class="duong" id="bln-kiem-da">Đã gửi — máy lấy số ở lượt kế tiếp (15 phút một lần)</span>` : ''}</span>
    <button type="button" class="btn sm" id="bln-kiem" ${cho > 0 || tt.kiem_yc ? 'disabled' : ''} title="Máy lấy lại số HRM ở lượt kế tiếp rồi so với số lúc chốt">Kiểm tra</button></div>`; };
// việc máy lỗi của ngày: lý do + Thử lại (chỉ Chủ)
const loiHtml = (sau, o) => (!sau.loi.length ? '' : html`<div class="bln-khoi do" id="bln-mayloi"><h3>Việc máy lỗi (${sau.loi.length})</h3>${sau.loi.map((m) => html`<div class="bln-sau-dong do" data-loiid="${m.id}">
  <div><strong>${tenViec(m)}</strong>${m.ten || m.ma ? ` · ${m.ten || m.ma}` : ''}${m.ca || m.cs ? ` · ${[m.ca, m.cs].filter(Boolean).join(' ')}` : ''}</div>
  <div class="tt">${m.trang === 'loi_xoa' ? 'Hoàn lại lỗi' : 'Lỗi'}: ${m.loi || 'không rõ'}</div>${o.chu && !o.khoaThang
  ? html`<div class="bln-sau-nut"><button type="button" class="btn sm secondary" data-thulai="${m.id}">Thử lại</button></div>` : ''}</div>`)}</div>`);
// khối "HRM đổi sau chốt": dòng đỏ (lúc chốt → bây giờ + 3 nút) · máy đang sửa lại / chờ anh sửa (Hoàn tác) · đã về như lúc chốt (xanh, kèm lịch sử)
const doiHtml = (sau, o, R) => { if (!sau.dong.length) return '';
  const nut = (x) => { if (o.khoaThang) return ''; const v = sau.sua.get(x.dong) || [];
    if (x.trang === 'doi') return html`<div class="bln-sau-nut">${o.chu && v.length ? html`<button type="button" class="btn sm" data-sualai="${x.dong}">Cho máy sửa lại theo số đã chốt</button><span class="st-meta">— máy ${v.map((y) => tenViec(y, true)).join(' + ')}</span>` : ''}
      <button type="button" class="btn sm secondary" data-tusua="${x.dong}">Anh tự sửa trên HRM</button>${o.chu ? html`<button type="button" class="btn sm secondary" data-mongay="${x.dong}">Mở lại ngày</button>` : ''}</div>`;
    return x.trang === 'cho_anh' && x.s?.tu_sua_luc ? html`<div class="bln-sau-nut"><button type="button" class="btn sm secondary" data-tusuabo="${x.dong}">Hoàn tác</button></div>` : ''; };
  return html`<div class="bln-khoi${sau.n ? ' do' : ''}" id="bln-doi"><h3>HRM đổi sau chốt (${sau.n})</h3><div class="st-meta">Lúc chốt = số đã chốt (số web, hoặc số HRM nếu anh đã chọn Theo HRM) · bây giờ = file HRM mới nhất.</div>
    ${sau.dong.map((x) => { const lsd = lsDong(sau.ls, x.dong, x.s);
      return html`<div class="bln-sau-dong ${x.trang}${x.ve ? ' ve' : ''}" data-sau="${x.dong}" data-trang="${x.trang}"><div><strong>${tenDong(x.dong, R, x.s)}</strong> · <span class="tt">${NHAN_SAU[x.trang] || x.trang}</span></div>
        ${x.trang !== 'khop' ? html`<div>${chuDoi(x)}</div>` : ''}${lsd.length ? html`<div class="bln-sau-ls">${chuoi(lsd)}</div>` : ''}${nut(x)}</div>`; })}</div>`; };
// Lịch sử sửa HRM của ngày: cũ → mới, không nút
const lsHtml = (sau, R) => html`<details open id="bln-ls" class="bln-ls"><summary><strong>Lịch sử sửa HRM (${sau.ls.length})</strong> <span class="st-meta">— ghi theo giờ, không xoá, không sửa</span></summary>${sau.ls.length
  ? html`<ol>${sau.ls.map((x) => html`<li data-luc="${x.luc || ''}" data-loai="${x.loai || ''}"><span class="mo">${luc(x.luc)}</span> · <strong>${LS_TEN[x.loai] || x.loai}</strong>${x.dong ? ` · ${tenDong(x.dong, R)}` : ''}${x.ghi
    ? ` · ${x.ghi}` : ''}${['chot', 'chot_lai', 'so_bu'].includes(x.loai) && x.boi_ten ? ` — ${x.boi_ten}` : ''}${LS_SO.includes(x.loai) && x.so ? ` (HRM ${tienHrm(x.so)})` : ''}</li>`)}</ol>`
  : html`<div class="st-meta">Chưa có dòng nào.</div>`}</details>`;
const sauHtml = (o, sau, R) => { const { tt = {}, doc } = o, chuaSo = !!doc && !doc.loi && !(doc.so || []).length;
  const ghi = !doc ? html`<div class="st-meta" id="bln-sau-nap">Đang đọc lịch sử của ngày…</div>`
    : doc.loi ? html`<div class="alert warn" id="bln-sau-loi">Chưa đọc được lịch sử của ngày (${doc.loi}) — anh tải lại trang.</div>`
    : chuaSo ? html`<div class="alert warn" id="bln-sau-chua">${tt.chot?.nguon === 'tuan' ? `Ngày này chốt từ Chốt tuần cũ, chưa có số lúc chốt để so — ${o.chu ? 'web đang lưu số lúc chốt (một lần).' : 'Chủ mở ngày này một lần là web tự lưu.'}` : 'Chưa có số lúc chốt để so.'}</div>`
    : !o.coFile ? html`<div class="st-meta" id="bln-sau-file">Chưa có file HRM đủ phần tiền — chưa so được số HRM bây giờ với số lúc chốt.</div>` : '';
  return html`<div id="bln-sauchot" class="bln-sauchot">${kiemHtml(tt, o)}${ghi}${sau && !doc?.loi ? html`${loiHtml(sau, o)}${doiHtml(sau, o, R)}${lsHtml(sau, R)}` : ''}</div>`; };

const COL8 = [9, 23, 8.5, 8, 8.5, 10, 7, 26];   // % bề ngang: Cơ sở · Nhân viên · Giờ · Lương web · HRM thực nhận · Tiền ăn thông ca · Chênh · Xử lý
const khoiHtml = (b, o) => {
  const d = b.dau, than = b.cs.map((c) => csHtml(b, c, o));
  return html`<section class="bln-ca" data-ca="${b.ca}"><div class="bln-ca-dau"><strong>${TEN_KHOI[b.ca] || b.ca}</strong><span>${d.nguoi} người · Web ${vnd(d.web)} | HRM ${vnd(d.hrm)}${d.chenh
    ? ` · chênh ${d.chenh > 0 ? '+' : '−'}${vnd(Math.abs(d.chenh))}` : ''}${d.chon ? ` · ${d.chon} cần chọn` : ''}${d.may ? ` · ${d.may} máy sẽ sửa` : ''}</span></div>
    <div class="bln-cuon"><table class="bln-t8"><colgroup>${COL8.map((x) => html`<col style="width:${x}%">`)}</colgroup><thead><tr><th class="t">Cơ sở</th><th class="t">Nhân viên</th><th>Giờ (web / HRM)</th><th>Lương web</th><th>HRM thực nhận</th><th>Tiền ăn thông ca</th><th>Chênh</th><th class="t">Xử lý</th></tr></thead>
    <tbody>${than.some((x) => x) ? than : html`<tr class="bln-het"><td class="t mo" colspan="8">Không có chỗ cần xử lý ở khối này.</td></tr>`}</tbody></table></div></section>`;
};

const thanhHtml = (o, t) => {
  const { d, tt = {}, chu, khoaThang, ds = [] } = o, [dau, ten] = TRANG[t.trang] || ['', ''], i = ds.indexOf(d);
  const nav = html`<span class="bln-nav"><button type="button" class="btn sm secondary" id="bln-truoc" ${i <= 0 ? 'disabled' : ''}>‹ Ngày trước</button><button type="button" class="btn sm secondary" id="bln-sau" ${i < 0 || i >= ds.length - 1 ? 'disabled' : ''}>Ngày sau ›</button></span>`;
  const chu2 = tt.chot ? html`Đã chốt lúc ${luc(tt.chot.luc)} bởi ${tt.chot.boi || '?'}${tt.chot.nguon === 'tuan' ? ' (từ Chốt tuần cũ)' : ''} · ${t.vi}${chu && !khoaThang ? html` <button type="button" class="btn sm secondary" id="bln-mo">Mở lại ngày</button>` : ''}`
    : ['can_xu_ly', 'san_sang'].includes(t.trang) ? `${t.n.chon ? `Còn ${t.n.chon} chỗ chưa chọn` : 'Đã chọn hết'} · ${t.n.may} việc máy sẽ làm trên HRM sau khi chốt` : t.vi;
  return html`<div id="bln-thanh" class="bln-thanh ${t.trang}"><div><strong>${dau} ${ten}</strong> · ${tenNgay(d)}${nav}</div><div>${chu2}</div>${tt.mo && !tt.chot
    ? html`<div class="st-meta">Mở lại lúc ${luc(tt.mo.luc)} bởi ${tt.mo.boi || '?'}: ${tt.mo.ly_do || ''}</div>` : ''}${khoaThang ? html`<div class="st-meta">Tháng đã Chốt tháng — không chốt / mở lại ngày được nữa.</div>` : ''}</div>`;
};
const congHtml = (C) => html`<div class="bln-cong" id="bln-cong"><div><strong>Cộng cả ngày</strong> <span class="mo">(lương theo giờ + cộng − trừ − phạt, không tính Lela Box và tiền ăn thông ca)</span>:
  Web ${vnd(C.web)} | HRM ${vnd(C.hrm)}${C.chenh ? html` · chênh ${chenhHtml(C.chenh)}` : ''}${C.theoHrm ? ` · ${C.theoHrm} dòng tự theo HRM` : ''}${C.choXuLy ? html` · <span class="cam">${C.choXuLy} chỗ chờ xử lý</span>` : ''}</div>
  <div class="bln-cong-cs">${C.cs.map((c) => html`<div><strong>${c.cs}</strong> · Web ${vnd(c.web)} | HRM ${vnd(c.hrm)}${c.chenh ? html` · chênh ${chenhHtml(c.chenh)}` : ''}</div>`)}</div></div>`;
const chotThanh = ({ d, khoaThang }, t) => html`<div class="bln-chot-thanh" id="bln-chot-w"><div><strong>${t.trang === 'can_xu_ly' ? `Còn ${t.n.chon} chỗ chưa chọn` : t.trang === 'san_sang' ? 'Đã chọn hết' : t.vi}</strong>
  · ${t.n.may} việc máy sẽ làm trên HRM sau khi chốt</div>
  <button type="button" class="btn" id="bln-chot" ${t.trang === 'san_sang' && !khoaThang ? '' : 'disabled'}>Chốt ngày ${dm(d)}</button>
  <div class="st-meta">Chốt mọi cơ sở của ngày. Chốt xong máy làm các việc đã tích ở lượt máy kế tiếp (15 phút một lần), mọi việc ghi vào Lịch sử sửa HRM của ngày; máy làm xong có nút Kiểm tra.</div></div>`;

// ---- một ngày. o = { d, t (trangNgay của ngày), tt (mục ngày máy chủ), rows, ctx, loc: 'tat'|'can', moCs: Set 'ca|cơ sở' đã mở, moDong: khoá dòng đang mở chi tiết,
//      chu (Chủ), khoaThang (tháng đã Chốt tháng), doc (app_bln_ngay_doc của ngày đã chốt — sổ máy, số lúc chốt, lịch sử), ds (các ngày của tháng),
//      coFile (đã có file HRM đủ phần tiền — so được số sau chốt), moLs: Set khoá dòng đang mở "Lịch sử HRM ca này" }
export function ngayHtml(o) {
  const { d, t, tt = {}, rows = [], ctx = {}, loc = 'tat', moCs = new Set(), moDong = null, khoaThang = false, doc = null, coFile = true, moLs = new Set() } = o;
  const khoa = !!tt.chot || khoaThang, N = nhomNgay(rows, { d, ...ctx }), so = doc ? new Map((doc.may || []).map((s) => [String(s.k), s])) : null;
  const sau = tt.chot && doc && !doc.loi ? sauTinh({ d, rows, ctx, doc, coFile }) : null;   // ngày đã chốt: so số HRM bây giờ với số lúc chốt
  const can = N.reduce((a, b) => a + b.cs.reduce((x, c) => x + c.xl.filter(laCan).length, 0), 0), ko = { loc, moCs, moDong, rows, khoa, khoaT: khoaThang, so, dong: dongCua(N), moLs,   // khoaT: phiếu nhập tay chỉ khoá khi Chốt tháng (R1 — không khoá theo ngày)
    sau: sau && { by: new Map(sau.dong.map((x) => [x.dong, x])), ls: sau.ls, so: doc.so || [] } };
  const R = new Map([...ko.dong].map(([r, k]) => [k, r]));
  return html`<div id="bln-ngay" data-d="${d}" data-trang="${t.trang}">${thanhHtml(o, t)}${tt.chot ? sauHtml({ ...o, coFile }, sau, R) : ''}
    <div class="bln-loc"><button type="button" id="bln-loc-tat" class="${loc !== 'can' ? 'on' : ''}">Tất cả</button><button type="button" id="bln-loc-can" class="${loc === 'can' ? 'on' : ''}">Chỉ chỗ cần xử lý (${can})</button></div>
    ${N.map((b) => khoiHtml(b, ko))}${congHtml(congNgay(rows, { d, ...ctx }))}${tt.chot ? '' : chotThanh(o, t)}</div>`;
}

// ---- gói lệnh Chốt ngày: hàm thuần goiChot ở bln_ngay_tinh.js (phần việc 7 — thêm việc Máy gỡ lịch kiểu B, khoá dòng của việc); giữ tên ở đây cho trang gọi.
export { goiChot } from './bln_ngay_tinh.js?v=2026.12.18.10';
