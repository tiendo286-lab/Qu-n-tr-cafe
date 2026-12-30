// Tab riêng "Duyệt theo buổi" (anh Tiến 30/11/2026; ba nút + chọn quán: tệp 229, anh duyệt 30/11): Cần duyệt · Tổng quan · Lịch sử đã duyệt.
// Tab cũ (Yêu cầu duyệt, Nghỉ & làm thay) giữ nguyên. Chỉ Chủ / Quản lý tổng. Địa chỉ: ?xem=can|tong|lichsu|tien&kieu=thang|ngay|nguoi|db&cs=<mã quán>&thang=YYYY-MM&ngay=YYYY-MM-DD&nv=<mã người>; ?ca=YYYY-MM-DD|Ca mở thẳng một buổi.
import { render as rerender, state } from '../app.js?v=2026.12.30.4';
import { rpc } from '../sb.js?v=2026.12.30.4';
import { $, go, html, raw, str } from '../ui.js?v=2026.12.30.4';
import { dmy } from '../tien.js?v=2026.12.30.4';
import { DB_CSS } from '../dinh_bien_tinh.js?v=2026.12.30.4';
import { mountX2Board } from './duyet_buoi_bang.js?v=2026.12.30.4';
import { SUA_CSS } from './duyet_buoi_sua.js?v=2026.12.30.4';
import { veTong, TONG_CSS, KIEU } from './duyet_buoi_tong.js?v=2026.12.30.4';
import { veLichSu, LS_CSS } from './duyet_buoi_ls.js?v=2026.12.30.4';
import { veTienMat, TIEN_CSS } from './duyet_buoi_tien.js?v=2026.12.30.4';
import { haiDanhSach } from '../tien_mat_tinh.js?v=2026.12.30.4';
import { veThuViec, TV_CSS } from './duyet_buoi_tv.js?v=2026.12.30.4';
import { ftLechDong } from '../ft_lech_tinh.js?v=2026.12.30.4';

export const perm = null;   // vào theo VAI, kiểm ở dưới và ở máy chủ
const XEM = [['can', 'Cần duyệt'], ['tong', 'Tổng quan'], ['lichsu', 'Lịch sử đã duyệt'], ['tien', 'Trả tiền mặt']];   // tien: tệp 233 · thẻ Chốt tuần (tệp 310) đã bỏ — 19/12 Đối soát lương HRM chốt theo ngày; đường cũ ?xem=tuan app.js tự chuyển sang trang đó
const CSS = `#db-page{max-width:1500px;display:flex;flex-direction:column;gap:14px}#db-x2{min-width:0;display:flex;flex-direction:column;gap:12px;overflow-x:auto}
.db-tabs{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.db-tab,.db-sub{border:1px solid var(--line-strong);background:var(--card);color:var(--ink);border-radius:999px;font:inherit;font-weight:600;cursor:pointer;min-height:40px;padding:6px 16px}
.db-sub{font-size:14px;min-height:36px;padding:4px 14px}.db-tab[aria-pressed="true"]{background:var(--primary);border-color:var(--primary);color:#fff}.db-sub[aria-pressed="true"]{background:var(--caramel-soft);border-color:var(--primary);color:var(--primary-dark)}
.db-link{border:0;background:none;padding:0;font:inherit;font-weight:600;color:var(--primary);text-decoration:underline;cursor:pointer}
#db-dl .card{display:flex;flex-direction:column;gap:8px}#db-dl h3{margin:0;font-size:16px}#db-dl ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:4px 16px}
#db-dl li{display:flex;gap:8px;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);padding:4px 0;min-width:0}#db-dl li span{min-width:0;overflow-wrap:anywhere}
#db-ft .ft-lech{border:2px solid #fca5a5;background:#fef2f2;display:flex;flex-direction:column;gap:6px}#db-ft summary{cursor:pointer;color:#b91c1c;font-size:16px;font-weight:700}
#db-ft ul{list-style:none;margin:4px 0 0;padding:0;display:flex;flex-direction:column;gap:8px}#db-ft li{border-top:1px solid #fecaca;padding-top:8px;display:flex;flex-direction:column;gap:4px;min-width:0;overflow-wrap:anywhere}
#db-ft .ftl-k{color:#b91c1c;font-weight:700}#db-ft .toolbar{display:flex;flex-wrap:wrap;gap:6px}
@media(max-width:640px){.db-tab{flex:1 1 auto;padding:6px 10px}}`;

export async function render({ params } = {}) {
  if (!['chu', 'ql_tong'].includes(state.me?.role)) return { title: 'Không có quyền', html: html`<div class="card">Bạn không có quyền vào trang này.</div>` };
  const p = params || {}, nay = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10), ngayOk = /^\d{4}-\d{2}-\d{2}$/.test(p.ngay || '');
  const V = { xem: p.ca ? 'can' : XEM.some(([k]) => k === p.xem) ? p.xem : 'can', kieu: KIEU.some(([k]) => k === p.kieu) ? p.kieu : 'thang', cs: Number(p.cs) || null, ca: p.ca || '', nv: Number(p.nv) || null,
    thang: /^\d{4}-\d{2}$/.test(p.thang || '') ? p.thang : ngayOk ? p.ngay.slice(0, 7) : nay.slice(0, 7), ngay: ngayOk ? p.ngay : nay, nay };
  const url = (x) => { const q = { xem: V.xem, kieu: V.xem === 'tong' ? V.kieu : '', cs: V.cs || '', thang: V.thang === nay.slice(0, 7) ? '' : V.thang, ngay: V.kieu === 'ngay' && V.xem === 'tong' ? V.ngay : '', ...x };
    return '/quan-ly/duyet-buoi?' + Object.entries(q).filter(([k, v]) => v !== '' && v != null && !(k === 'xem' && v === 'can') && !(k === 'kieu' && v === 'thang')).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&'); };
  let todo; [todo, V._thang] = await Promise.all([rpc('app_cv_todo'), rpc('app_cv_thang', { p_month: V.thang }).catch((e) => { if (V.xem === 'tong') throw e; return null; })]);
  const quan = [...new Map((V._thang || []).map((x) => [x.branch_id, x.branch])).entries()].map(([id, name]) => ({ id, name }));
  for (const t of todo) if (!quan.some((q) => q.id === t.branch_id)) quan.push({ id: t.branch_id, name: t.branch });
  if (V.cs && !quan.some((q) => q.id === V.cs)) V.cs = null;
  const dem = (id) => todo.filter((t) => !id || t.branch_id === id).length;
  const thanh = () => html`<div class="db-tabs" role="group" aria-label="Kiểu xem">${XEM.map(([k, l]) => html`<button type="button" class="db-tab" data-xem="${k}" aria-pressed="${V.xem === k}">${l}${k === 'can' ? ` ${dem()}` : k === 'tien' ? html` <span id="db-tien-n">${V.nTien ?? ''}</span>` : ''}</button>`)}</div>
      <div class="db-tabs" role="group" aria-label="Cơ sở"><button type="button" class="db-sub" data-cs="" aria-pressed="${!V.cs}">Tất cả cơ sở${dem() ? ` · ${dem()}` : ''}</button>${quan.map((q) => html`<button type="button" class="db-sub" data-cs="${q.id}" aria-pressed="${V.cs === q.id}">${q.name}${dem(q.id) ? ` · ${dem(q.id)}` : ''}</button>`)}</div>
      ${V.xem === 'tong' ? html`<div class="db-tabs" role="group" aria-label="Cách xem tổng quan">${KIEU.map(([k, l]) => html`<button type="button" class="db-sub" data-kieu="${k}" aria-pressed="${V.kieu === k}">${l}</button>`)}${V.kieu === 'ngay' ? '' : html`<input class="input sm" type="month" id="db-m" value="${V.thang}" aria-label="Tháng" style="width:auto;margin-left:auto">`}</div>` : ['lichsu', 'tien'].includes(V.xem) ? html`<div class="db-tabs"><input class="input sm" type="month" id="db-m" value="${V.thang}" aria-label="Tháng" style="width:auto"></div>` : ''}`;
  return {
    title: 'Duyệt theo buổi',
    html: html`${raw(`<style>${CSS}${DB_CSS}${TONG_CSS}${LS_CSS}${SUA_CSS}${TIEN_CSS}${TV_CSS}</style>`)}<div id="db-page">
      <div class="page-head"><div><h1>Duyệt theo buổi</h1><div class="sub">Nghỉ và làm thay của các cơ sở.</div></div></div>
      <div id="db-bar" class="stack" style="gap:8px">${thanh()}</div>
      <div id="db-tv"></div><div id="db-ft"></div><div id="db-x2"><div class="st-meta">Đang tải…</div></div><div id="db-dl"></div></div>`,
    async mount(root) {
      const host = $('#db-x2', root), bar = $('#db-bar', root);
      // số trên nút Trả tiền mặt: người chưa có phiếu + phiếu lương chưa có người của tháng đang xem. Đọc sau, không làm chậm trang; máy chủ chưa có hàm thì để trống.
      const ghiTien = (T) => { if (!T) return; const H = haiDanhSach(T.nguoi, T.phieu, V.cs); V.nTien = H.nguoi.length + H.phieu.length || ''; const n = $('#db-tien-n', bar); if (n) n.textContent = V.nTien; };
      const demTien = () => rpc('app_tm_thang', { p_month: V.thang }).then(ghiTien).catch(() => {});
      const demLai = async () => { const t = await rpc('app_cv_todo').catch(() => null); if (t) { todo = t; bar.innerHTML = str(thanh()); } };
      bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
        if (d.xem) go(url({ xem: d.xem, ca: '', nv: '' })); else if ('cs' in d) go(url({ cs: d.cs, nv: V.nv || '' })); else if (d.kieu) go(url({ kieu: d.kieu, ngay: d.kieu === 'ngay' ? V.ngay : '' })); });
      bar.addEventListener('change', (e) => { if (e.target.id === 'db-m' && e.target.value) go(url({ thang: e.target.value })); });
      const mo = { ngay: (d) => go(url({ xem: 'tong', kieu: 'ngay', ngay: d, thang: '' })), ca: (k) => go(url({ xem: 'can', ca: k, kieu: '', ngay: '', thang: '' })), nguoi: (id) => go(url({ xem: 'tong', kieu: 'nguoi', nv: id || '', ngay: '' })), lichsu: () => go(url({ xem: 'lichsu', kieu: '', ngay: '' })) };
      // tệp 231 — Buổi cần xem lại: buổi có dây chuyền ba người (người nghỉ, người quán khác về thay, người làm ngoài lịch ở quán kia). Chỉ liệt kê + mở buổi, không tự đổi.
      // Tháng đang xem; từ ngày 1 đến ngày 5 xem thêm tháng trước (tháng trước còn sửa được tới ngày 5).
      const dlBox = $('#db-dl', root), thangTruoc = (m) => { const d = new Date(m + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() - 1); return d.toISOString().slice(0, 7); };
      let hongDl = false;
      const veDl = async () => { hongDl = false; if (V.xem !== 'can' || !dlBox) return; const ms = V.thang === nay.slice(0, 7) && Number(nay.slice(8)) <= 5 ? [thangTruoc(V.thang), V.thang] : [V.thang];
        const L = (await Promise.all(ms.map((m) => rpc('app_cv_goi_y_doi_lich', { p_month: m }).catch(() => { hongDl = true; return []; })))).flat().filter((g) => g && (!V.cs || [g.branch_a, g.branch_c].includes((quan.find((q) => q.id === V.cs) || {}).name)));
        const B = new Map(); for (const g of L) { const k = `${g.date}|${g.shift}`, x = B.get(k) || { k, date: g.date, shift: g.shift, quan: new Set(), duyet: false }; x.quan.add(`${g.branch_a} ⇄ ${g.branch_c}`); x.duyet = x.duyet || !!g.da_duyet; B.set(k, x); }
        const ds = [...B.values()], nhom = (t, a) => (a.length ? html`<div><b>${t} (${a.length})</b></div><ul>${a.map((x) => html`<li><span>${dmy(x.date)} · Ca ${x.shift} · ${[...x.quan].join(', ')}</span><button type="button" class="btn sm secondary" data-dlmo="${x.k}">Mở</button></li>`)}</ul>` : '');
        dlBox.innerHTML = ds.length ? str(html`<div class="card"><h3>Buổi cần xem lại: đổi lịch nhờ người thay</h3><div class="st-meta">Buổi có người nghỉ, người quán khác về làm thay và người làm ngoài lịch ở quán kia. Web chỉ liệt kê, không tự đổi; bấm Mở rồi bấm gợi ý 💡 ở cột của người nghỉ.</div>${nhom('Đã duyệt, cần xem lại', ds.filter((x) => x.duyet))}${nhom('Chưa duyệt', ds.filter((x) => !x.duyet))}</div>`) : '';
        if (hongDl) { dlBox.insertAdjacentHTML('beforeend', '<div class="alert off" id="db-dl-hong">Chưa đọc được phần Buổi cần xem lại. <button type="button" class="btn sm secondary">Thử lại</button></div>'); $('#db-dl-hong button', dlBox).onclick = () => veDl(); } };
      dlBox?.addEventListener('click', (e) => { const b = e.target.closest('[data-dlmo]'); if (b) mo.ca(b.dataset.dlmo); });
      // tệp 368 (anh Tiến 30/12 "Sửa luôn"): Ca FULL TIME còn lệch — khung đỏ ngay trên bảng, khỏi mở từng ca. Tháng đang xem + tháng trước; chỉ đọc.
      const ftBox = $('#db-ft', root), cuoiThang = (m) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)).toISOString().slice(0, 10);
      const veFt = async () => { if (V.xem !== 'can' || !ftBox) return; const den = cuoiThang(V.thang) < nay ? cuoiThang(V.thang) : nay;
        let L; try { L = await rpc('app_ft_lech', { p_from: `${thangTruoc(V.thang)}-01`, p_to: den }); } catch { ftBox.innerHTML = ''; return; }   // máy chủ chưa có hàm / khoảng ngày lạ: để trống
        L = (Array.isArray(L) ? L : []).filter((x) => !V.cs || x.branch_id === V.cs);
        ftBox.innerHTML = L.length ? str(html`<details class="card ft-lech" open><summary>⚠ Ca FULL TIME còn lệch (${L.length})</summary>
          <div class="st-meta">Một ca FULL TIME nằm trên hai phiếu (Chiều + Tối, hoặc Sáng + Chiều) thì hai phiếu phải ghi giống nhau. Sửa xong ca nào thì ca đó tự hết khỏi đây.</div>
          <ul>${L.map((x) => { const d = ftLechDong(x); return html`<li data-ftl="${x.date}|${x.employee_id}"><div><b>${d.ngay} · ${d.quan} · ${d.ai}</b> — <span class="ftl-k">${d.tieuDe}</span></div>
            <div class="st-meta">${d.chiTiet}</div><div class="st-meta">Cách sửa: ${d.cach}</div>
            <div class="toolbar">${d.buoi.map((b) => html`<button type="button" class="btn sm secondary" data-ftmo="${b.key}">Mở Ca ${b.shift}</button>`)}</div></li>`; })}</ul></details>`) : ''; };
      ftBox?.addEventListener('click', (e) => { const b = e.target.closest('[data-ftmo]'); if (b) mo.ca(b.dataset.ftmo); });
      const doiXong = async () => { await demLai(); await Promise.all([veDl(), veFt()]); };
      const bang = { cs: V.cs, quan, thang: { [V.thang]: V._thang }, onMo: mo.ca, onEdit: doiXong, onChange: doiXong, onTien: demTien };
      try {
        if (V.xem === 'can') { veThuViec($('#db-tv', root), { quan, onDoi: () => rerender() }).catch(() => {}); veFt().catch(() => {}); await mountX2Board(host, { tab: 'duyet', all: true, ca: V.ca, ...bang }); await veDl(); }   // 30/12: người thử việc chưa có tài khoản
        else if (V.xem === 'lichsu') await veLichSu(host, V, mo);
        else if (V.xem === 'tien') await veTienMat(host, V, { mo, dem: ghiTien });
        else await veTong(host, V, { mo, todo: () => todo, quan, thang: V._thang, bang: (el, d) => mountX2Board(el, { tab: 'duyet', all: true, ngay: d, ...bang }) });
      } catch (e) { host.innerHTML = str(html`<div class="alert off">Không tải được: ${e?.message || e} <button type="button" class="btn sm secondary" id="db-lai">Thử lại</button></div>`); $('#db-lai', host).onclick = () => rerender(); }
      if (V.xem !== 'tien') demTien();
    },
  };
}
