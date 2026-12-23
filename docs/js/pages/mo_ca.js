// Mở ca đầu giờ (anh Tiến chốt 15/12/2026, tệp 309): chờ ca trước gửi phiếu → xem việc tồn đọng + kiểm từng khách nợ
// (Khách còn ngồi = từ giờ ca này chịu · Không thấy khách = ca đang chịu trước đó vẫn chịu) → Mở ca → trang "Mở ca thành công" để mọi người chụp nộp HRM.
// Chỉ xem + ghi lần tích; thu nợ, tích việc xong vẫn ở phiếu chốt ca.
import { rpc } from '../sb.js?v=2026.12.23.11';
import { fmt } from '../tien.js?v=2026.12.23.11';
import { $, $$, html, showSaved, str } from '../ui.js?v=2026.12.23.11';

export const perm = 'chot_ca';

const dd = (d) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : '');
const caOf = (shift, d) => `Ca ${shift} ${dd(d)}`;
const ngayTu = (d, nay) => { const n = Math.round((Date.parse(nay) - Date.parse(d)) / 864e5); return n <= 0 ? 'hôm nay' : `${n} ngày`; };
const hm = (t) => String(t || '').slice(11, 16);

const CSS = html`<style>
.mc { max-width: 640px; } .mc-top { margin-bottom: 4px; } .mc-top a { color: var(--muted); text-decoration: none; font-size: 15px; }
.mc .sub { color: var(--muted); font-size: 15px; margin: 2px 0 14px; } .mc .alert { margin-bottom: 14px; }
.mc .card { padding: 16px; margin-bottom: 14px; } .mc h2 { font-size: 16px; margin: 0 0 6px; display: flex; justify-content: space-between; align-items: center; gap: 8px; text-transform: uppercase; letter-spacing: .02em; }
.mc-r { display: flex; gap: 10px; padding: 11px 0; border-top: 1px solid var(--line-soft); } .mc-r:first-of-type { border-top: 0; } .mc-r .g { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.mc-r .c { font-size: 15.5px; line-height: 1.4; } .mc .m { font-size: 13px; color: var(--muted); margin-top: 3px; } .mc-r .a, .mc-d .a { font-weight: 700; white-space: nowrap; font-size: 15.5px; }
.mc-d { padding: 12px 0; border-top: 1px solid var(--line-soft); } .mc-d:first-of-type { border-top: 0; } .mc-d .l { display: flex; justify-content: space-between; gap: 10px; } .mc-d .l > div { min-width: 0; overflow-wrap: anywhere; }
.mc-t2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 9px; }
.mc-t2 button { min-height: 44px; border-radius: 10px; border: 1.5px solid var(--line); background: #fff; font: inherit; font-size: 14px; font-weight: 600; color: var(--ink-2); cursor: pointer; }
.mc-t2 button.on.ngoi { background: var(--ok-bg); border-color: #4a9a63; color: var(--ok-ink); } .mc-t2 button.on.khong { background: var(--off-bg); border-color: #c0504d; color: var(--off-ink); }
.mc-tot { display: flex; justify-content: space-between; border-top: 2px solid var(--line); padding-top: 10px; margin-top: 4px; font-weight: 700; font-size: 16px; }
.mc .btn.w { width: 100%; font-size: 17px; } .mc .e { color: var(--muted); font-size: 14.5px; padding: 6px 0; } .mc .h { text-align: center; color: var(--muted); font-size: 13px; margin-top: 10px; }
.mc-ok { text-align: center; padding: 6px 10px 10px; } .mc-ok .i { width: 58px; height: 58px; border-radius: 50%; background: #2f7d46; color: #fff; font-size: 34px; line-height: 58px; margin: 0 auto 6px; }
.mc-ok > b { font-size: 22px; display: block; } .mc-ok span { color: var(--ink-2); font-size: 14.5px; }
.mc.xong .mc-r { padding: 7px 0; } .mc.xong .mc-r .c { font-size: 14px; } .mc.xong .card { padding: 12px 14px; margin-bottom: 10px; } .mc.xong h2 { font-size: 14.5px; }
.mc-tag { display: inline-block; font-size: 11.5px; font-weight: 700; border-radius: 6px; padding: 1px 6px; } .mc-tag.ngoi { background: var(--ok-bg); color: var(--ok-ink); } .mc-tag.khong { background: var(--off-bg); color: var(--off-ink); }
body.mc-chup .tabbar { display: none !important; }
</style>`;

export async function render({ params }) {
  const id = Number(params.id);
  if (!id) return { title: 'Mở ca', html: html`<div class="card">Thiếu mã phiếu ca.</div>` };
  let V = await rpc('app_ca_mo_xem', { p_report: id });
  const chon = new Map();   // debt_id → 'ngoi' | 'khong'
  let timer = null;

  const head = () => { const r = V.report; return html`<div class="mc-top"><a href="#/ca?ngay=${r.work_date}&cn=${r.branch_id}">‹ Chốt ca</a></div>
    <h1>Mở ca</h1><div class="sub">${r.branch_code} · Ca ${r.shift} · ${dd(r.work_date)}${r.start_time ? ` · ${r.start_time}–${r.end_time || ''}` : ''}</div>`; };
  const viecRow = (h, ngan) => html`<div class="mc-r"><div class="g"><div class="c">${h.content}</div><div class="m">${caOf(h.from_shift, h.from_date)}${ngan ? '' : ` · ${h.created_by_name || ''} ghi`}${h.from_date < V.report.work_date ? html` · <b style="color:#9a3412">${ngayTu(h.from_date, V.report.work_date)}</b>` : ''}</div></div></div>`;
  const viecCard = (ngan) => html`<div class="card" id="mc-viec"><h2>Việc tồn đọng <span class="pill mute">${V.viec.length}${ngan ? '' : ' việc'}</span></h2>
    ${V.viec.length ? V.viec.map((h) => viecRow(h, ngan)) : html`<div class="e">Không có việc tồn đọng.</div>`}</div>`;

  function choHtml() {
    const t = V.truoc;
    return html`${head()}<div class="alert warn" id="mc-cho"><b>Ca ${t.shift}${t.work_date !== V.report.work_date ? ' ' + dd(t.work_date) : ''} chưa gửi phiếu chốt ca.</b><br>Ca trước ghi xong bàn giao, khách nợ và gửi phiếu thì bạn mới mở ca được. Trang tự cập nhật, không cần tải lại.</div>
      <div class="card"><h2>Việc tồn đọng <span class="pill mute">đang chờ</span></h2><div class="e">Hiện sau khi ca trước gửi phiếu.</div></div>
      <div class="card"><h2>Khách đang nợ <span class="pill mute">đang chờ</span></h2><div class="e">Hiện sau khi ca trước gửi phiếu.</div></div>
      <button class="btn w" disabled>Chờ ca ${t.shift} gửi phiếu…</button>`;
  }
  function kiemHtml() {
    const con = V.no.filter((d) => !chon.has(d.id)).length, t = V.truoc;
    const tong = V.no.reduce((s, d) => s + Number(d.amount || 0), 0);
    return html`${head()}<div class="alert ${t && !t.id ? 'warn' : 'ok'}">${t ? (t.id ? `Ca ${t.shift} đã gửi phiếu${t.completed_at ? ' lúc ' + hm(t.completed_at) : ''}. ` : `Ca ${t.shift} ${dd(t.work_date)} không có phiếu chốt ca. `) : ''}Đọc việc tồn đọng, rồi <b>nhìn quanh quán kiểm từng khách nợ</b>.</div>
      ${viecCard(false)}
      <div class="card" id="mc-no"><h2>Khách đang nợ <span class="pill ${con ? 'warn' : 'mute'}">${con ? `còn ${con} chưa kiểm` : `${V.no.length} khoản`}</span></h2>
        ${V.no.length ? V.no.map((d) => { const k = chon.get(d.id); return html`<div class="mc-d" data-no="${d.id}"><div class="l"><div><div class="c">${d.table_name || '(không tên)'}</div>
            <div class="m">Nợ từ ${d.from_shift ? caOf(d.from_shift, d.from_date) : 'ngoài ca ' + dd(d.from_date)} · ${ngayTu(d.from_date, V.report.work_date)}${d.truoc_kind === 'khong' ? ' · ca trước: không thấy khách' : d.truoc_kind === 'ngoi' ? ' · ca trước: khách còn ngồi' : ''}</div></div><div class="a">${fmt(d.amount)}</div></div>
          <div class="mc-t2"><button type="button" class="ngoi ${k === 'ngoi' ? 'on' : ''}" data-k="ngoi" aria-pressed="${k === 'ngoi'}">${k === 'ngoi' ? '✓ ' : ''}Khách còn ngồi</button><button type="button" class="khong ${k === 'khong' ? 'on' : ''}" data-k="khong" aria-pressed="${k === 'khong'}">${k === 'khong' ? '✗ ' : ''}Không thấy khách</button></div>
          ${k === 'khong' ? html`<div class="m" style="color:var(--off-ink)">${d.chiu_label} chịu khoản này. Quản lý sẽ xem.</div>` : k === 'ngoi' ? html`<div class="m" style="color:var(--ok-ink)">Từ giờ ca ${V.report.shift} chịu khoản này.</div>` : ''}</div>`; })
          : html`<div class="e">Không có khách nào đang nợ.</div>`}
        ${V.no.length ? html`<div class="mc-tot"><span>Tổng</span><span>${fmt(tong)}</span></div>` : ''}</div>
      <button class="btn w" id="mc-mo" ${con ? 'disabled' : ''}>${con ? `Kiểm hết khách nợ để mở ca (còn ${con})` : 'Mở ca'}</button>
      <div class="h">Tích "Khách còn ngồi" là từ giờ <b>ca ${V.report.shift} chịu</b> khoản đó. Khách trả nợ thì ghi ở phiếu chốt ca như hiện nay.</div>`;
  }
  function xongHtml() {
    const m = V.mo, r = V.report, toi = V.nhan.filter((d) => d.nhan === 'ngoi').reduce((s, d) => s + Number(d.amount || 0), 0);
    return html`<div class="mc-ok" id="mc-xong"><div class="i">✓</div><b>Mở ca thành công</b><span>${r.branch_code} · Ca ${r.shift} · ${dd(r.work_date)}${r.start_time ? ` · ${r.start_time}–${r.end_time || ''}` : ''}</span><br>
        <span>Mở lúc <b>${hm(m.opened_at)}</b> · người mở <b>${m.opened_by_name || ''}</b>${m.muon ? ' · mở muộn' : ''}</span>${m.truoc_note ? html`<br><span class="m">${m.truoc_note}</span>` : ''}</div>
      <div class="alert warn" style="text-align:center;font-size:13.5px"><b>Mọi người trong ca chụp màn hình này nộp vào HRM</b></div>
      ${viecCard(true)}
      <div class="card" id="mc-nhan"><h2>Khách nợ <span class="pill mute">${V.nhan.length}${V.nhan.length ? ' · ' + fmt(V.nhan.reduce((s, d) => s + Number(d.amount || 0), 0)) : ''}</span></h2>
        ${V.nhan.length ? V.nhan.map((d) => html`<div class="mc-r"><div class="g"><div class="c">${d.table_name || '(không tên)'}${d.closed ? ' · đã trả' : ''}</div><div class="m"><span class="mc-tag ${d.nhan}">${d.nhan === 'ngoi' ? `Còn ngồi · ca ${r.shift} chịu` : `Không thấy · ${d.chiu_label} chịu`}</span></div></div><div class="a">${fmt(d.amount)}</div></div>`)
          : html`<div class="e">Lúc mở ca không có khách nào đang nợ.</div>`}
        ${V.nhan.length ? html`<div class="mc-tot" style="font-size:14.5px"><span>Ca ${r.shift} đang chịu</span><span>${fmt(toi)}</span></div>` : ''}</div>
      ${r.status === 'dang_chot' ? html`<a class="btn secondary w" href="#/ca/phieu?id=${r.id}">Vào phiếu chốt ca</a>` : ''}`;
  }
  const body = () => (V.mo ? xongHtml() : V.cho ? choHtml() : kiemHtml());

  return {
    title: 'Mở ca',
    html: html`${CSS}<div class="mc ${V.mo ? 'xong' : ''}" id="mc">${body()}</div>`,
    mount(root) {
      const box = $('#mc', root || document);
      const draw = () => { box.className = 'mc' + (V.mo ? ' xong' : ''); document.body.classList.toggle('mc-chup', !!V.mo); box.innerHTML = str(body()); bind(); };
      const conTrang = () => location.hash.startsWith('#/ca/mo');
      document.body.classList.toggle('mc-chup', !!V.mo);
      const doc = async () => { if (!conTrang()) { clearInterval(timer); document.body.classList.remove('mc-chup'); return; }
        try { const x = await rpc('app_ca_mo_xem', { p_report: id }); const doi = x.cho !== V.cho || !!x.mo !== !!V.mo; V = x; if (doi) draw(); } catch (e) { /* mạng chập chờn: thử lại lượt sau */ } };
      function bind() {
        clearInterval(timer); if (V.cho && !V.mo) timer = setInterval(doc, 20000);
        $$('[data-no] [data-k]', box).forEach((b) => b.addEventListener('click', () => { chon.set(Number(b.closest('[data-no]').dataset.no), b.dataset.k); draw(); }));
        $('#mc-mo', box)?.addEventListener('click', async (e) => {
          e.currentTarget.disabled = true;
          try { V = await rpc('app_ca_mo', { p_report: id, p_nhan: [...chon].map(([debt_id, kind]) => ({ debt_id, kind })) }); window.scrollTo(0, 0); draw(); }
          catch (err) { showSaved(err.message, true); try { V = await rpc('app_ca_mo_xem', { p_report: id }); [...chon.keys()].forEach((k) => { if (!V.no.some((d) => d.id === k)) chon.delete(k); }); } catch (_) { /* giữ màn cũ */ } draw(); }
        });
      }
      bind();
      window.addEventListener('hashchange', function bo() { if (!conTrang()) { clearInterval(timer); document.body.classList.remove('mc-chup'); window.removeEventListener('hashchange', bo); } });
    },
  };
}

// Phiếu chốt ca gọi trước khi vẽ: chưa mở ca mà bắt buộc (ca trước đã gửi) → sang trang Mở ca. Lỗi / máy chủ chưa có hàm → không chặn.
export async function moCaXem(reportId) {
  try { return await rpc('app_ca_mo_xem', { p_report: reportId }); } catch (e) { return null; }
}
export const canMoCa = async (reportId) => { const v = await moCaXem(reportId); return !!(v && v.bat_buoc && !v.mo && !v.cho); };
// Ca đã mở: dòng đầu phiếu chốt ca dẫn lại trang "Mở ca thành công" — người đến sau mở trên máy mình để chụp nộp HRM (thiết kế 15/12: "mở lại được trong ca")
export const moDaMo = (v) => (v && v.mo && v.report ? html`<a class="alert ok mc-vao" href="#/ca/mo?id=${v.report.id}" style="display:block;text-decoration:none;margin:0 0 12px;overflow-wrap:anywhere">✓ Đã mở ca lúc <b>${hm(v.mo.opened_at)}</b>${v.mo.opened_by_name ? ` · ${v.mo.opened_by_name}` : ''}. <b>Xem trang Mở ca để chụp nộp HRM ›</b></a>` : '');
