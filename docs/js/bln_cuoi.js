// Bảng lương theo ngày — khung "Cuối tháng" (anh Tiến 10/12/2026: bỏ trang Đối soát lương HRM cũ, chuyển sang đây):
// ① Xuất file phiếu nhập HRM (chỉ phiếu anh đã tích "đồng ý lập"; còn dòng đỏ chưa Duyệt / Chốt thì chặn như cũ)
// ② Chốt bảng công tháng / Mở lại (chỉ Chủ — app_luong_khoa / app_luong_mo, tệp 302; bảng kiểm chỉ nhắc, không chặn).
// Khoá "Bù vào web" giống trang cũ (bang_cong_hrm_ca_tinh.js): lc:<mã nv>:<yyyymmdd>:<cơ sở×100 + ca×10 + 5>.
import { CA_SO, CS_SO } from './bang_cong_hrm_ca_tinh.js?v=2026.12.18.10';
import { dyK } from './bang_cong_hrm_tinh.js?v=2026.12.18.10';
import { html } from './ui.js?v=2026.12.18.10';

const vnd = (n) => Math.round(Number(n) || 0).toLocaleString('vi-VN');
export const sach = (X, f) => { const wb = X.utils.book_new(), ws = X.utils.aoa_to_sheet(f.rows); ws['!cols'] = [12, 30, 24, 14, 12, 16, 16, 14, 12, 60].map((wch) => ({ wch })); X.utils.book_append_sheet(wb, ws, f.sheet); return wb; };
export const taiVe = (blob, ten) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ten; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };

// Gắn khoá Bù cho mọi dòng "HRM có công, web không ghi đi làm" của tháng (r.buK) và dấu "đã bù" cho dòng web đã bù (r.daBu).
export function ganBu(B, buDs = []) {
  const dung = new Set(buDs.map((b) => String(b.k)));
  const gk = (k) => { const m = /^lc:(\d+):(\d{4})(\d\d)(\d\d):\d+$/.exec(k); return m ? { e: Number(m[1]), d: `${m[2]}-${m[3]}-${m[4]}` } : null; };
  for (const n of Object.values(B?.ngay || {})) for (const r of n.rows) {
    if (r.kieu === 'hrm' && r.bu && r.e && r.hrm?.vao && r.hrm?.ra) {
      let so = (CS_SO[r.cs] || 9) * 100 + (CA_SO[r.ca] || 0) * 10 + 5, k = `lc:${r.e}:${r.d.replace(/-/g, '')}:${so}`;
      while (dung.has(k)) { so += 1000; k = `lc:${r.e}:${r.d.replace(/-/g, '')}:${so}`; }
      dung.add(k); r.buK = k; }
    if (r.kieu === 'lam') { const b = buDs.find((x) => { const g = gk(String(x.k)); return g && g.e === r.e && g.d === r.d && (x.cs || r.cs) === r.cs && (x.ca || r.ca) === r.ca; }); if (b) r.daBu = String(b.k); } }
}

// Phiếu web đã tích "đồng ý lập" trong tháng, chia theo HRM đã có / còn thiếu (kiểm tra sau khi tải lại file).
export const phieuTich = (P, T, xong) => { const a = P.hrm.flatMap((p) => p.items.filter((i) => !i.tm && xong.has(dyK(i.k))).map((i) => ({ ...i, code: p.code, name: p.name, s: T?.get(i.k) })));
  return { tat: a, co: a.filter((i) => i.s?.trang === 'co'), thieu: a.filter((i) => i.s?.trang !== 'co') }; };

// o = { B, F, L, ml, month, ngayDo: [ngày còn dòng đỏ], tich, nMau, kt, chu, choDuyet, dbCon, nayThang }
export function cuoiHtml(o) {
  const { B, F, L, ml, kt, chu, tich } = o, daChot = !!(kt?.qua_han && !kt?.mo), red = B?.tong.dong || 0;
  const khoa = !L ? 'Chưa có file Báo cáo lương HRM của tháng.' : '';   // 11/12 anh Tiến: còn dòng đỏ vẫn tải được file phiếu ("tải file hrm để thêm phiếu trước, k cần đủ") — chỉ nhắc vàng
  const tong = F ? F.files.reduce((a, f) => a + f.so, 0) : 0;
  const xuat = html`<div class="bln-cu" id="bln-xuat"><h3>① Xuất file phiếu nhập HRM</h3>
    ${khoa ? html`<div class="alert error" id="bln-x-khoa">${khoa}</div>` : red ? html`<div class="alert warn" id="bln-x-nhac">Còn ${red} dòng đỏ chưa Duyệt / Chốt (ngày ${o.ngayDo.map((d) => Number(d.slice(8))).join(', ')}) — vẫn tải được file phiếu đã tích, nhớ xử lý dòng đỏ sau.</div>` : ''}
    ${!F ? '' : tong ? html`<div class="bln-row" style="justify-content:space-between;align-items:center"><div><strong id="bln-x-so">${tong} phiếu đã tích · ${F.files.length} file</strong>
        <div class="bln-chu" id="bln-x-fs">${F.files.map((f, i) => html`${i ? ' · ' : ''}<span class="bln-xf" data-loai="${f.loai}" data-cs="${f.cs}">${f.loai === 'cong' ? 'cộng' : 'trừ'} ${f.cs} ${f.so}</span>`)}</div></div>
        <button type="button" class="btn sm" id="bln-x-zip" ${khoa ? 'disabled' : ''}>Tải tất cả</button></div>
      <div class="bln-row" style="margin-top:6px"><label class="btn sm secondary" style="cursor:pointer">Danh sách nhân viên HRM (để điền email)${o.nMau ? ` — đã chọn ${o.nMau} file` : ''}<input type="file" id="bln-x-mau" accept=".xlsx,.xls" multiple hidden></label><span class="bln-chu">tải về một file .zip, trong đó mỗi chi nhánh một file phiếu cộng, một file phiếu trừ</span></div>`
      : html`<div class="alert warn" id="bln-x-het">Chưa có phiếu nào để đưa vào file${F.bo.chuaTich ? ' — anh tích ô "đồng ý lập" ở các dòng vàng trước' : ''}.</div>`}
    ${F && (F.bo.chuaTich || F.bo.daCo || F.bo.may) ? html`<div class="bln-chu" id="bln-x-bo">Không đưa vào file: ${[F.bo.chuaTich ? `${F.bo.chuaTich} phiếu chưa tích "đồng ý lập"` : '', F.bo.daCo ? `${F.bo.daCo} phiếu HRM đã có` : '', F.bo.may ? `${F.bo.may} phiếu tuần đã Chốt tuần do máy lập trên HRM` : ''].filter(Boolean).join(' · ')}.</div>` : ''}
    ${F?.thieu.length ? html`<div class="bln-chu vang" id="bln-x-thieu">${F.thieu.length} phiếu đã tích nhưng web chưa tính được tiền — anh tự lập trên HRM (xem chữ vàng ở dòng đó).</div>` : ''}
    ${tich?.tat.length ? html`<div class="${tich.thieu.length ? 'bln-chu' : 'grn'}" id="bln-x-kt">Kiểm tra sau khi tải lại file HRM: HRM đã có <strong>${tich.co.length}/${tich.tat.length}</strong> phiếu đã tích${tich.thieu.length ? ` · còn thiếu ${tich.thieu.length}` : ' — đủ cả'}.</div>` : ''}</div>`;
  const muc = [[!red, red ? `Còn ${red} dòng đỏ (lệch chấm công) chưa Duyệt / Chốt.` : 'Không còn dòng đỏ.'],
    [!(B?.tong.phieu), B?.tong.phieu ? `Còn ${B.tong.phieu} dòng vàng — HRM chưa có phiếu cộng / trừ.` : 'Phiếu cộng / trừ: HRM đã có đủ.'],
    [!o.dbCon, o.dbCon ? `Còn ${o.dbCon} ca thừa / thiếu người so với định biên chưa bấm Đồng ý.` : 'Định biên: đủ hoặc đã Đồng ý hết.'],
    [!o.choDuyet, o.choDuyet ? `Còn ${o.choDuyet} dòng nghỉ / làm thay chưa duyệt (Duyệt theo buổi).` : 'Nghỉ / làm thay đã duyệt hết.']];
  const chot = html`<div class="bln-cu" id="bln-chot"><h3>② Chốt bảng công tháng ${ml}</h3>
    ${daChot ? html`<div class="alert ok" id="bln-chot-da"><strong>Đã chốt.</strong> Không ai sửa được nghỉ, làm thay, x2, giờ công, ghép tiền mặt của tháng này.
        ${chu ? html`<div style="margin-top:6px"><button type="button" class="btn sm secondary" id="bln-chot-mo">Mở lại</button></div>` : html`<div class="bln-chu">Cần sửa thì nhờ Chủ mở lại.</div>`}</div>`
      : html`${kt?.mo ? html`<div class="alert warn" id="bln-chot-dangmo">Tháng này đã chốt, đang MỞ LẠI: ${kt.boi || ''} mở lúc ${o.luc(kt.luc)}, lý do: ${kt.ly_do}. Sửa xong bấm Chốt lại.</div>` : ''}
        <div class="bln-kt" id="bln-chot-kt">${muc.map(([ok, t]) => html`<div class="${ok ? 'grn' : 'bln-kt-con'}">${ok ? '✓' : '•'} ${t}</div>`)}</div>
        ${o.month >= o.nayThang ? html`<div class="bln-chu" id="bln-chot-chua">Hết tháng ${ml} mới chốt được.</div>`
          : chu ? html`<div style="margin-top:6px"><button type="button" class="btn sm" id="bln-chot-btn">${kt?.mo ? 'Chốt lại' : 'Chốt'} bảng công tháng ${ml}</button> <span class="bln-chu">bảng kiểm chỉ để nhắc, không chặn</span></div>`
            : html`<div class="bln-chu" id="bln-chot-chu">Chỉ Chủ chốt bảng công tháng.</div>`}`}</div>`;
  return html`<div class="bln-box" id="bln-cuoi"><div class="bln-row" style="justify-content:space-between;margin-bottom:8px"><strong>Cuối tháng ${ml}</strong><span class="bln-chu">Làm sau cùng: xử lý hết dòng đỏ ở bảng dưới → tích "đồng ý lập" các phiếu vàng → tải file phiếu, nhập vào HRM → tải lại Báo cáo lương để kiểm tra → Chốt tháng.</span></div>
    <div class="bln-cuoi2">${xuat}${chot}</div></div>`;
}

// ---- Ghép mã thử việc (anh Tiến 11/12/2026): web ghi ca bằng mã TV…, trên HRM người đó đã có mã số → ghép một lần, nhớ luôn.
// G = app_bc_ma_ghep(): [{ e, code, name, ma, boi, luc }]. Ghép rồi thì web coi ca của mã TV là ca của mã HRM (so ca, phiếu, file phiếu dùng mã HRM).
const gonMa = (c) => String(c ?? '').trim().replace(/^0+(?=.)/, '').toUpperCase();
const tuTen = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().split(/\s+/).filter((t) => t && t !== 'nvm');   // "nvm" = nhân viên mới (web hay ghi sau tên)
const giongTen = (web, hrm) => { const a = tuTen(web), b = new Set(tuTen(hrm)); return a.length > 0 && a.every((t) => b.has(t)); };   // mọi chữ của tên web đều có trong tên HRM
export function apDungGhep(W, D, G) {
  const m = new Map((G || []).map((g) => [Number(g.e), g.ma]));
  if (!m.size) return;
  for (const w of W || []) if (m.has(Number(w.e))) { w.maWeb = w.code; w.code = m.get(Number(w.e)); }
  for (const r of D?.rows || []) if (m.has(Number(r.employee_id))) { r.maWeb = r.code; r.code = m.get(Number(r.employee_id)); }
}
// Người web có ca trong tháng (không trả ngoài) mà mã không có trong file HRM → cần ghép; mã HRM chưa thuộc ai trên web → để chọn.
export function canGhep(W, L, G) {
  if (!L?.nv) return { can: [], le: [] };
  const daGhep = new Set((G || []).map((g) => Number(g.e))), coWeb = new Set((W || []).map((w) => gonMa(w.code)));
  const by = new Map();
  for (const w of W || []) { if (w.tm || daGhep.has(Number(w.e)) || L.nv[gonMa(w.code)]) continue;
    const x = by.get(w.e) || by.set(w.e, { e: Number(w.e), code: w.code, name: w.name, ngay: new Set() }).get(w.e); x.ngay.add(w.d); }
  const hc = new Map();   // mã HRM có ca trong tháng mà không thuộc ai trên web: số ca, cơ sở
  for (const c of L.ca || []) { const ma = gonMa(c.ma); if (coWeb.has(ma)) continue; const x = hc.get(ma) || hc.set(ma, { ma: c.maGoc || c.ma, ten: c.ten || L.nv[ma]?.ten || '', so: 0, cs: new Set() }).get(ma); x.so += 1; x.cs.add(c.cs); }
  for (const [ma, v] of Object.entries(L.nv)) if (!coWeb.has(ma) && !hc.has(ma)) hc.set(ma, { ma: v.maGoc || ma, ten: v.ten || '', so: 0, cs: new Set() });   // mã có trong file mà tháng này chưa có ca
  const le = [...hc.values()].map((x) => ({ ...x, cs: [...x.cs].join(', ') })).sort((a, b) => String(a.ma).localeCompare(String(b.ma), 'vi', { numeric: true }));
  const can = [...by.values()].map((x) => ({ ...x, ngay: [...x.ngay].sort(), goiY: (() => { const g = le.filter((h) => giongTen(x.name, h.ten)); return g.length === 1 ? g[0].ma : ''; })() }));
  return { can, le };
}
export function ghepHtml({ W, L, G, ml, sua }) {
  const { can, le } = canGhep(W, L, G);
  if (!can.length && !(G || []).length) return '';
  const ngayVi = (ds) => ds.map((d) => Number(d.slice(8))).join(', ');
  return html`<div class="bln-box" id="bln-ghep"><div class="bln-row" style="justify-content:space-between"><strong>Ghép mã thử việc</strong><span class="bln-chu">Web ghi ca bằng mã thử việc (TV…) mà trên HRM người đó đã có mã số → chọn mã HRM để web coi là một người. Ghép một lần, các tháng sau tự nhớ.</span></div>
    ${can.length ? html`<div class="bln-chu" style="margin:6px 0">${can.length} mã trên web có ca tháng ${ml} nhưng không có trong file HRM. Ai chỉ thử việc không lương (không có trên HRM) thì không cần ghép — bấm <strong>Thử việc, không lương</strong> ở bảng ngày.</div>
      <div class="bln-cuon"><table class="bln-t" id="bln-ghep-t" style="width:auto;min-width:0"><tr><th class="t">Mã trên web</th><th class="t">Ca web tháng ${ml}</th><th class="t">Mã trên HRM</th><th></th></tr>
      ${can.map((x) => html`<tr data-ghep="${x.e}"><td class="t"><strong>${x.code}</strong> – ${x.name}</td><td class="t">${x.ngay.length} ngày (ngày ${ngayVi(x.ngay)})</td>
        <td class="t"><select class="input sm" data-ghepma="${x.e}" ${sua ? '' : 'disabled'}><option value="">— chọn mã HRM —</option>${le.map((h) => html`<option value="${h.ma}" ${h.ma === x.goiY ? 'selected' : ''}>${h.ma} – ${h.ten} (${h.so ? `${h.so} ca HRM · ${h.cs}` : 'chưa có ca trên HRM'})</option>`)}</select>${x.goiY ? html` <span class="bln-tag x2">trùng tên</span>` : ''}</td>
        <td class="t">${sua ? html`<button type="button" class="bln-nut ch" data-ghepok="${x.e}">Ghép</button>` : ''}</td></tr>`)}</table></div>` : ''}
    ${(G || []).length ? html`<div style="margin-top:8px" id="bln-ghep-da"><strong>Đã ghép:</strong> ${(G || []).map((g, i) => html`${i ? ' · ' : ''}<span data-ghepda="${g.e}">${g.code} – ${g.name} → HRM <strong>${g.ma}</strong>${sua ? html` <button type="button" class="bln-nut ht" data-ghepbo="${g.e}">Bỏ ghép</button>` : ''}</span>`)}</div>` : ''}</div>`;
}

// ---- Thẻ "Phiếu sẽ tải" (anh Tiến 11/12/2026: "nên cho t trang xem toàn bộ phiếu sẽ tải" → chọn "Xem + tích tại chỗ"):
// mọi phiếu web mà HRM CHƯA có (đã tích và chưa tích), tích / bỏ tích ngay trên bảng, lọc theo loại / chi nhánh / trạng thái.
// P = phieuHrm(...), T = phieuTrangThai(P, L, mau, tu).T, xong = Set dấu đã tích (dyK). Phiếu HRM đã có y hệt (trang 'co') không hiện, chỉ đếm.
export const LOAI_PHIEU = { x2: 'Cộng x2', tc: 'Phụ cấp thông ca', tay_c: 'Cộng nhập tay', tru: 'Trừ nghỉ', phat: 'Phạt bỏ ca', am: 'Trừ âm tiền', tay_t: 'Trừ nhập tay' };
export function dsPhieu(P, T, xong) {
  const ds = []; let daCo = 0;
  for (const p of P?.hrm || []) for (const i of p.items) {
    const s = T?.get(i.k); if (!s) continue;
    if (s.trang === 'co') { daCo += 1; continue; }
    const dy = dyK(i.k);
    ds.push({ k: i.k, dy, code: p.code, name: p.name, d: i.date, cs: i.branch, loai: i.loai, cong: !!s.laCong, tien: s.tien, gc: s.gc, vi: s.vi, thieu: s.trang === 'thieu', tich: xong.has(dy) }); }
  const xep = (a, b) => String(a.d).localeCompare(String(b.d)) || String(a.cs).localeCompare(String(b.cs)) || String(a.code).localeCompare(String(b.code), 'vi', { numeric: true });
  return { ds: ds.sort(xep), daCo };
}
// L = { loai, cs, tt: 'tich' | 'chua' | 'thieu', q }
export function locPhieu(ds, L = {}) {
  const q = String(L.q || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
  return ds.filter((x) => (!L.loai || x.loai === L.loai) && (!L.cs || x.cs === L.cs)
    && (!L.tt || (L.tt === 'tich' ? x.tich && !x.thieu : L.tt === 'chua' ? !x.tich && !x.thieu : x.thieu))
    && (!q || `${x.code} ${x.name}`.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().includes(q)));
}
// tổng: phiếu VÀO FILE = đã tích và tính được tiền
export const tongPhieu = (ds) => ds.reduce((a, x) => { if (x.tich && !x.thieu) { a.vao += 1; if (x.cong) a.cong += x.tien || 0; else a.tru += x.tien || 0; } if (x.tich) a.tich += 1; return a; }, { vao: 0, tich: 0, cong: 0, tru: 0 });
export function phieuTaiHtml({ ds, daCo, L = {}, ml, coFile }) {
  const loc = locPhieu(ds, L), t = tongPhieu(ds), tl = tongPhieu(loc), dangLoc = !!(L.loai || L.cs || L.tt || L.q);
  const csCo = [...new Set(ds.map((x) => x.cs))].sort(), loaiCo = Object.keys(LOAI_PHIEU).filter((k) => ds.some((x) => x.loai === k));
  const sel = (k, opts, ten) => html`<select class="input sm" data-pt="${k}" aria-label="${ten}">${opts.map(([v, c]) => html`<option value="${v}" ${(L[k] || '') === v ? 'selected' : ''}>${c}</option>`)}</select>`;
  const coTheTich = loc.filter((x) => !x.thieu), chuaTich = coTheTich.filter((x) => !x.tich).length, daTich = coTheTich.filter((x) => x.tich).length;
  return html`<div class="bln-ca" data-xem="phieu"><strong>Phiếu sẽ tải — tháng ${ml}</strong><span id="bln-pt-so">Vào file <strong>${t.vao}</strong> phiếu · cộng ${vnd(t.cong)}đ · trừ ${vnd(t.tru)}đ · đã tích ${t.tich}/${ds.length}${daCo ? ` · HRM đã có ${daCo} phiếu (không cần tải)` : ''}</span></div>
    ${!coFile ? html`<div class="alert warn" id="bln-pt-chua">Chưa có file Báo cáo lương HRM của tháng — chưa biết phiếu nào HRM đã có, chưa tải được file phiếu.</div>` : ''}
    <div class="bln-row" style="margin:8px 0;gap:6px;flex-wrap:wrap">
      ${sel('loai', [['', 'Mọi loại'], ...loaiCo.map((k) => [k, LOAI_PHIEU[k]])], 'Lọc loại phiếu')}
      ${sel('cs', [['', 'Mọi chi nhánh'], ...csCo.map((c) => [c, c])], 'Lọc chi nhánh')}
      ${sel('tt', [['', 'Đã tích + chưa tích'], ['tich', 'Đã tích'], ['chua', 'Chưa tích'], ['thieu', 'Chưa tính được tiền']], 'Lọc trạng thái')}
      <input class="input sm" id="bln-pt-q" placeholder="Tìm tên / mã" autocomplete="off" value="${L.q || ''}" style="max-width:180px">
      ${dangLoc ? html`<a href="#" id="bln-pt-bo">bỏ lọc</a>` : ''}</div>
    <div class="bln-row" style="margin-bottom:8px;gap:6px;flex-wrap:wrap;align-items:center">
      <button type="button" class="btn sm secondary" id="bln-pt-tichhet" ${chuaTich ? '' : 'disabled'}>Tích hết ${chuaTich} phiếu đang hiện</button>
      <button type="button" class="btn sm secondary" id="bln-pt-bohet" ${daTich ? '' : 'disabled'}>Bỏ tích ${daTich} phiếu đang hiện</button>
      <button type="button" class="btn sm" id="bln-pt-zip" ${coFile && t.vao ? '' : 'disabled'}>Tải tất cả (${t.vao} phiếu)</button>
      <span class="bln-chu" id="bln-pt-kq"></span></div>
    ${dangLoc ? html`<div class="bln-chu" id="bln-pt-loc">Đang hiện ${loc.length}/${ds.length} phiếu · trong đó vào file ${tl.vao} (cộng ${vnd(tl.cong)}đ · trừ ${vnd(tl.tru)}đ)</div>` : ''}
    <div class="bln-cuon"><table class="bln-t" id="bln-pt" style="min-width:860px">
      <tr><th class="t" style="width:44px">Tích</th><th class="t">Ngày</th><th class="t">Chi nhánh</th><th class="t">Nhân viên</th><th class="t">Loại</th><th>Cộng</th><th>Trừ</th><th class="t">Ghi chú trên phiếu</th></tr>
      ${loc.length ? loc.map((x) => html`<tr class="${x.thieu ? 'l' : x.tich ? '' : 'p'}" data-pt-k="${x.k}"><td class="t"><input type="checkbox" class="check" data-dy="${x.dy}" ${x.tich ? 'checked' : ''} aria-label="Đồng ý lập phiếu này"></td>
        <td class="t"><a href="#" data-den="${x.d}">${x.d.slice(8)}/${x.d.slice(5, 7)}</a></td><td class="t">${x.cs}</td><td class="t">${x.code} – ${x.name}</td><td class="t">${LOAI_PHIEU[x.loai] || x.loai}</td>
        <td>${x.cong ? (x.tien ? vnd(x.tien) : '?') : ''}</td><td>${x.cong ? '' : (x.tien ? vnd(x.tien) : '?')}</td>
        <td class="t bln-chu" style="white-space:normal">${x.gc}${x.thieu ? html`<div class="red">Chưa vào file: ${x.vi} — anh tự lập trên HRM</div>` : ''}</td></tr>`)
        : html`<tr><td class="bln-giua" colspan="8" id="bln-pt-trong">${ds.length ? 'Không có phiếu nào khớp bộ lọc.' : 'Không có phiếu nào HRM chưa có.'}</td></tr>`}</table></div>
    <div class="bln-chu" style="margin-top:6px">Chỉ phiếu đã tích và tính được tiền mới vào file (mỗi chi nhánh một file phiếu cộng, một file phiếu trừ). Dòng vàng = chưa tích · dòng đỏ = web chưa tính được tiền. Bấm ngày để sang bảng ngày đó.</div>`;
}
