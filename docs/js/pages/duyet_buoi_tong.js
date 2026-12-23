// Tab Duyệt theo buổi › TỔNG QUAN (tệp 229): Cả tháng · Theo ngày · Theo người · Định biên. Chỉ xem (Theo ngày sửa được bằng khung Sửa của bảng).
import { rpc } from '../sb.js?v=2026.12.23.18';
import { $, html, str } from '../ui.js?v=2026.12.23.18';
import { dbMk, dbTxt, segTxt, tinhDB } from '../dinh_bien_tinh.js?v=2026.12.23.18';

export const KIEU = [['thang', 'Cả tháng'], ['ngay', 'Theo ngày'], ['nguoi', 'Theo người'], ['db', 'Định biên']];
const SH = ['Sáng', 'Chiều', 'Tối'], TH = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export const thu = (d) => { const [y, m, n] = d.split('-').map(Number); return `${TH[new Date(Date.UTC(y, m - 1, n)).getUTCDay()]} ${n}/${m}`; };
const hrs = (h) => (Number(h) || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const CHO = ['chua_phan_loai', 'cho_duyet', 'lech'];
const cong = (d, k) => new Date(Date.parse(d + 'T00:00:00Z') + k * 864e5).toISOString().slice(0, 10);
export const TONG_CSS = `.dbt-lg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13px;color:var(--muted)}.dbt-lg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:5px;vertical-align:-1px}
.dbt-scroll{overflow-x:auto}.dbt{border-collapse:separate;border-spacing:0;width:100%;font-variant-numeric:tabular-nums}.dbt th{text-align:left;font-size:13px;color:var(--muted);padding:6px 8px;white-space:nowrap}.dbt td{padding:5px 8px;border-top:1px solid var(--line);vertical-align:middle}.dbt .n{text-align:right}
.dbt td:first-child{white-space:nowrap;font-weight:600}.dbt-3{display:flex;gap:4px}.dbt-3 .dbt-o{min-width:36px;padding:2px 4px;font-size:13px}.dbt-o{width:100%;min-height:38px;border:0;border-radius:8px;font:inherit;font-weight:600;font-size:14px;cursor:pointer;padding:2px 6px}
.dbt-o.x{background:#dcfce7;color:#166534}.dbt-o.c{background:#fef3c7;color:#78350f}.dbt-o.d{background:#fee2e2;color:#b91c1c}.dbt-o.k{background:#f2ebe1;color:var(--muted);font-weight:400}.dbt-o.t{background:none;cursor:default;color:var(--muted)}
.dbt-cot{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;align-items:start}.dbt-c{border:1px solid var(--line);border-radius:12px;background:var(--card);padding:8px;display:flex;flex-direction:column;gap:6px;min-width:0}.dbt-c h3{margin:0;font-size:15px;display:flex;flex-wrap:wrap;gap:6px;align-items:baseline}
.dbt-sum{display:flex;flex-wrap:wrap;gap:6px 22px}.dbt-sum b{font-size:17px}.dbt-row{display:grid;grid-template-columns:72px minmax(0,1fr);gap:4px 12px;border-top:1px solid var(--line);padding-top:8px}`;

export async function veTong(host, V, A) {
  const cs = V.cs, B = A.quan.filter((q) => !cs || q.id === cs);
  if (V.kieu === 'ngay') {
    host.innerHTML = str(html`<div class="toolbar" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn sm secondary" data-ng="${cong(V.ngay, -1)}" aria-label="Ngày trước">◀</button><h2 style="margin:0">${thu(V.ngay)}</h2><button type="button" class="btn sm secondary" data-ng="${cong(V.ngay, 1)}" aria-label="Ngày sau">▶</button><input type="date" class="input sm" id="db-d" value="${V.ngay}" aria-label="Chọn ngày" style="width:auto"></div><div id="db-ngay"><div class="st-meta">Đang tải…</div></div>`);
    host.querySelectorAll('[data-ng]').forEach((b) => b.addEventListener('click', () => A.mo.ngay(b.dataset.ng))); $('#db-d', host).addEventListener('change', (e) => { if (e.target.value) A.mo.ngay(e.target.value); });
    await A.bang($('#db-ngay', host), V.ngay); return;
  }
  if (V.kieu === 'nguoi') { await nguoi(host, V, A, B); return; }
  const L = A.thang || await rpc('app_cv_thang', { p_month: V.thang }); const at = new Map(L.map((x) => [`${x.date}|${x.shift}|${x.branch_id}`, { ...x, d: tinhDB(x) }]));
  const [y, m] = V.thang.split('-').map(Number), cuoi = new Date(Date.UTC(y, m, 0)).getUTCDate(), days = Array.from({ length: cuoi }, (_, i) => `${V.thang}-${String(cuoi - i).padStart(2, '0')}`).filter((d) => d <= V.nay);
  if (V.kieu === 'db') { dinhBien(host, V, A, B, [...at.values()]); return; }
  const o = (d, sh, b, ngan) => { const x = at.get(`${d}|${sh}|${b}`); if (!x) return html`<span class="dbt-o t" style="display:inline-flex;align-items:center;justify-content:center">${ngan ? '' : 'chưa chốt'}</span>`;
    const c = x.do ? 'd' : CHO.includes(x.st) ? 'c' : x.st === 'da_duyet' ? 'x' : 'k', mk = dbMk(x.d), chu = { d: 'giờ sai', c: 'còn chờ', x: '✓ xong', k: '·' }[c];
    return html`<button type="button" class="dbt-o ${c}" data-d="${d}" aria-label="${thu(d)} ca ${sh} ${x.branch}: ${chu}${mk ? `, ${dbTxt(x.d)}` : ''}">${mk ? html`<span class="dbmk ${x.d.st}">${mk}</span>` : ''}${ngan ? sh[0] : chu}</button>`; };
  host.innerHTML = str(html`<section class="card stack" id="dbt-thang" style="gap:8px"><div class="dbt-lg"><span><i style="background:#dcfce7"></i>đã duyệt xong</span><span><i style="background:#fef3c7"></i>còn chờ</span><span><i style="background:#fee2e2"></i>có giờ sai</span><span><i style="background:#f2ebe1"></i>không ai nghỉ</span><span><b class="dbmk thieu" style="display:inline">−1</b> thiếu 1 người</span><span><b class="dbmk lech" style="display:inline">−giờ</b> thiếu một khoảng giờ</span><span><b class="dbmk thua" style="display:inline">+1</b> thừa 1 người</span></div>
    <div class="st-meta">${cs ? '' : 'Mỗi cơ sở ba ô: S sáng, C chiều, T tối. '}Bấm vào ô để mở ngày đó.</div>
    <div class="dbt-scroll"><table class="dbt"><thead><tr><th>Ngày</th>${cs ? SH.map((s) => html`<th>${s}</th>`) : B.map((b) => html`<th>${b.name}</th>`)}</tr></thead><tbody>${days.map((d) => html`<tr><td>${thu(d)}</td>${cs ? SH.map((s) => html`<td>${o(d, s, cs)}</td>`) : B.map((b) => html`<td><div class="dbt-3">${SH.map((s) => o(d, s, b.id, true))}</div></td>`)}</tr>`)}</tbody></table></div></section>`);
  host.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => A.mo.ngay(b.dataset.d)));
}

function dinhBien(host, V, A, B, L) {
  const LOC = [['thieu', 'Thiếu người'], ['lech', 'Thiếu một khoảng giờ'], ['thua', 'Thừa người'], ['du', 'Đủ']]; let loc = 'thieu';
  const X = L.filter((x) => B.some((b) => b.id === x.branch_id)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : SH.indexOf(b.shift) - SH.indexOf(a.shift)));
  const ve = () => { const dem = (Z, k) => Z.filter((x) => x.d.st === k).length;
    host.innerHTML = str(html`<div id="dbt-db" class="stack" style="gap:10px"><div class="db-tabs">${LOC.map(([k, l]) => html`<button type="button" class="db-sub" data-loc="${k}" aria-pressed="${loc === k}">${l} ${dem(X, k)}</button>`)}</div>
      <div class="dbt-cot">${B.map((b) => { const Z = X.filter((x) => x.branch_id === b.id), M = Z.filter((x) => x.d.st === loc);
        return html`<div class="dbt-c"><h3>${b.name} <span class="pill ${dem(Z, 'thieu') ? 'warn' : 'ok'}">${dem(Z, 'thieu')} ca thiếu</span></h3><div class="st-meta">Đủ ${dem(Z, 'du')} · thừa ${dem(Z, 'thua')} · thiếu người ${dem(Z, 'thieu')} · thiếu một khoảng giờ ${dem(Z, 'lech')} trên ${Z.length} ca</div>
          ${M.length ? M.map((x) => html`<div class="dbx ${x.d.st}"><div style="display:flex;gap:6px;flex-wrap:wrap"><b>${thu(x.date)} · Ca ${x.shift}</b><button type="button" class="db-link" data-d="${x.date}" style="margin-left:auto">mở</button></div><div>${x.d.have} / ${x.d.need} người · ${dbTxt(x.d)}</div>${x.d.segs.length ? html`<div>${segTxt(x.d)}</div>` : ''}</div>`) : html`<div class="st-meta">Không có ca nào.</div>`}</div>`; })}</div>
      <div class="st-meta">So tổng số người có mặt với định biên cần của ca (Cài đặt › Định biên; tuần đã chốt lịch thì theo bản lưu lúc chốt). Chỉ để theo dõi, không chặn duyệt. Lệch tới 30 phút lúc giao ca bỏ qua.</div></div>`);
    host.querySelectorAll('[data-loc]').forEach((b) => b.addEventListener('click', () => { loc = b.dataset.loc; ve(); })); host.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => A.mo.ngay(b.dataset.d))); };
  ve();
}

// Theo người: cộng từ các dòng ĐÃ DUYỆT của Bảng công cùng tháng (giờ trừ, phạt, x2 khớp Bảng công); Còn chờ = chưa duyệt.
async function nguoi(host, V, A, B) {
  const D = await rpc('app_bang_cong', { p_month: V.thang }); const ten = new Map(D.rows.map((r) => [r.employee_id, `${r.code} – ${r.name}`])), tenB = new Set(B.map((b) => b.name));
  const C = D.covers.filter((c) => !V.cs || tenB.has(c.branch)), by = new Map(), get = (id, nm) => { if (!by.has(id)) by.set(id, { id, ten: ten.get(id) || nm || `NV ${id}`, nghi: 0, tu_tim: 0, nho_ql: 0, ma_chay: 0, bo_ca: 0, doi_ca: 0, tru: 0, phat: 0, thay: 0, x2: 0, cho: 0, L: [] }); return by.get(id); };
  const seen = new Set();
  for (const c of C) {
    if (c.absent_id && !(c.approved && c.nghi_tinh === false)) { const x = get(c.absent_id, c.absent), k = `${c.report_id}|${c.absent_id}`; x.L.push({ c, vai: 'nghi' }); if (!c.approved) { if (!seen.has(k)) x.cho++; } else { if (!seen.has(k)) { x[c.reason] = (x[c.reason] || 0) + 1; if (c.reason !== 'doi_ca') x.nghi++; } x.tru += Number(c.deduct_hours) || 0; x.phat += Number(c.fine) || 0; } seen.add(k); }
    if (c.helper_id && !(c.approved && c.thay_tinh === false)) { const x = get(c.helper_id, c.helper); x.L.push({ c, vai: 'thay' }); if (!c.approved) x.cho++; else { x.thay++; if (c.x2) x.x2++; } }
  }
  // tệp 352: lượt nghỉ CHƯA ai phân loại (chưa có dòng nghỉ) cũng là "còn chờ" — trước đây không hiện ở cột nào, nên lệch với số "nghỉ" của Bảng công
  for (const r of D.rows) for (const n of r.nghi_chua_pl || []) { if (V.cs && !tenB.has(n.branch)) continue; const x = get(r.employee_id); x.cho++; x.L.push({ c: { ...n, chuaPl: true }, vai: 'nghi' }); }
  const R = [...by.values()].sort((a, b) => b.nghi - a.nghi || b.cho - a.cho || a.ten.localeCompare(b.ten, 'vi')), o = (v, t) => html`<td class="n">${v ? t ?? v : html`<span class="st-meta">–</span>`}</td>`;
  if (V.nv) { const x = by.get(V.nv), L = (x?.L || []).sort((a, b) => (a.c.date < b.c.date ? -1 : 1));
    host.innerHTML = str(html`<section class="card stack" id="dbt-nv" style="gap:10px"><div class="toolbar" style="gap:8px"><button type="button" class="btn sm secondary" data-nv="">◀ Mọi người</button><h2 style="margin:0">${x?.ten || ten.get(V.nv) || ''}</h2></div>
      ${x ? html`<div class="dbt-sum"><span><b>${x.nghi}</b> ca nghỉ</span><span><b>${x.thay}</b> ca làm thay</span><span><b>${x.x2}</b> ca x2</span><span><b>${hrs(x.tru)}</b> giờ trừ</span><span><b>${(x.phat / 1000).toLocaleString('vi-VN')}</b> nghìn phạt</span></div>${L.map(({ c, vai }) => html`<div class="dbt-row"><button type="button" class="db-link" data-d="${c.date}">${thu(c.date)}</button><div>Ca ${c.shift} ${c.branch}: ${c.chuaPl ? html`<b>nghỉ</b>, chưa phân loại` : vai === 'nghi' ? html`<b>nghỉ</b>, ${c.reason_label}${c.helper ? `, ${c.helper} làm thay` : ''}${Number(c.deduct_hours) ? ` · trừ ${hrs(c.deduct_hours)} giờ` : ''}${Number(c.fine) ? ` · phạt ${Number(c.fine).toLocaleString('vi-VN')}đ` : ''}` : html`<b>${c.absent ? 'làm thay' : 'làm thêm'}</b> ${c.absent || ''} ${hrs(c.hours)} giờ${c.x2 ? ' · x2' : ''}`} <span class="st-meta">${c.approved ? 'đã duyệt' : 'còn chờ'}</span></div></div>`)}` : html`<div class="st-meta">Tháng này không nghỉ, không làm thay${V.cs ? ' ở cơ sở này' : ''}.</div>`}</section>`);
  } else host.innerHTML = str(html`<section class="card stack" id="dbt-nguoi" style="gap:8px"><div class="st-meta">${V.cs ? `Chỉ tính các ca ở ${B[0]?.name}. ` : 'Cộng mọi cơ sở. '}Chỉ tính ca đã duyệt (cột Còn chờ là chưa duyệt, kể cả lượt nghỉ chưa phân loại). Cột Nghỉ + phần nghỉ còn chờ = số "nghỉ" ở Bảng công. Người đổi cơ sở không tính nghỉ. Bấm tên để xem từng lần.</div>
      ${R.length ? html`<div class="dbt-scroll"><table class="dbt"><thead><tr><th>Người</th>${['Nghỉ', 'Tự tìm', 'Nhờ QL', 'QL cho', 'Bỏ ca', 'Giờ trừ', 'Phạt', 'Làm thay', 'x2', 'Còn chờ'].map((h) => html`<th class="n">${h}</th>`)}</tr></thead><tbody>${R.map((x) => html`<tr data-emp="${x.id}"><td><button type="button" class="db-link" data-nv="${x.id}">${x.ten}</button></td>${o(x.nghi)}${o(x.tu_tim)}${o(x.nho_ql)}${o(x.ma_chay)}${o(x.bo_ca)}${o(x.tru, hrs(x.tru))}${o(x.phat, `${x.phat / 1000}k`)}${o(x.thay)}${o(x.x2)}${o(x.cho)}</tr>`)}</tbody></table></div>` : html`<div class="st-meta">Tháng này chưa có ai nghỉ hay làm thay.</div>`}</section>`);
  host.querySelectorAll('[data-nv]').forEach((b) => b.addEventListener('click', () => A.mo.nguoi(b.dataset.nv))); host.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => A.mo.ngay(b.dataset.d)));
}
